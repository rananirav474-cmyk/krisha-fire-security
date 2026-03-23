const Guard = require('../models/Guard');
const Client = require('../models/Client');

// Add Guard
exports.addGuard = async (req, res) => {
  try {
    const newGuard = new Guard(req.body);
    await newGuard.save();
    res.status(201).json(newGuard);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Get All Guards with Multi-Field Search
exports.getGuards = async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query = {
        $or: [
          { name: searchRegex },
          { phone: searchRegex },
          { email: searchRegex },
          { employmentType: searchRegex }
        ]
      };

      if (!isNaN(search)) {
        query.$or.push({ age: Number(search) });
        query.$or.push({ experience: Number(search) });
      }
    }

    let guards = await Guard.find(query).populate('assignedSite').populate('assignmentHistory.client');

    // auto relieve any guard whose assigned client's eventDate has passed
    const now = new Date();
    const toUpdate = [];
    guards.forEach(g => {
      if (g.status === 'Deployed' && g.assignedSite && g.assignedSite.eventDate) {
        const evDate = new Date(g.assignedSite.eventDate);
        // clear time component for comparison
        evDate.setHours(0,0,0,0);
        const today = new Date(now);
        today.setHours(0,0,0,0);
        if (evDate < today) {
          g.status = 'Available';
          g.assignedSite = null;
          // update history relievedAt if missing
          const lastEntry = g.assignmentHistory[g.assignmentHistory.length - 1];
          if (lastEntry && !lastEntry.relievedAt) {
            lastEntry.relievedAt = new Date();
          }
          toUpdate.push(g.save());
          // also remove from client's assignedGuards list if we know which client was last assigned
          const prevClientId = g.assignmentHistory[g.assignmentHistory.length-1]?.client;
          if (prevClientId) {
            toUpdate.push(
              Client.findByIdAndUpdate(prevClientId, {
                $pull: { assignedGuards: g._id }
              })
            );
          }
        }
      }
    });
    if (toUpdate.length) await Promise.all(toUpdate);

    // re-fetch after any modifications so client attachments are up‑to‑date
    guards = await Guard.find(query).populate('assignedSite').populate('assignmentHistory.client');
    res.json(guards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// NEW: Update Guard Details
exports.updateGuard = async (req, res) => {
  try {
    const guard = await Guard.findById(req.params.id);
    if (!guard) {
      return res.status(404).json({ message: "Guard not found" });
    }

    const prevStatus = guard.status;
    const prevSite = guard.assignedSite ? guard.assignedSite.toString() : null;

    // apply updates
    Object.assign(guard, req.body);

    // if guard is being relieved (status -> Available or assignedSite cleared)
    if ((prevStatus === 'Deployed' && guard.status === 'Available') ||
        (prevSite && !guard.assignedSite)) {
      // update last history entry's relievedAt if not already set
      const lastEntry = guard.assignmentHistory[guard.assignmentHistory.length - 1];
      if (lastEntry && !lastEntry.relievedAt) {
        lastEntry.relievedAt = new Date();
      }

      // if we were assigned to a client previously, pull ourselves from that client's array
      if (prevSite) {
        await Client.findByIdAndUpdate(prevSite, {
          $pull: { assignedGuards: guard._id }
        });
      }
    }

    await guard.save();
    res.json(guard);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Assign Guard to Client Site
exports.assignGuard = async (req, res) => {
  const { guardId, clientId } = req.body;
  try {
    const client = await Client.findById(clientId);
    if (!client) return res.status(404).json({ message: 'Client not found' });

    // load guard with populated history for conflict check
    const guard = await Guard.findById(guardId).populate('assignmentHistory.client');
    if (!guard) return res.status(404).json({ message: 'Guard not found' });

    // conflict if guard already has an assignment on same event date
    if (client.eventDate) {
      const target = new Date(client.eventDate).toDateString();
      const conflict = guard.assignmentHistory.some(h => {
        const ed = h.client?.eventDate;
        if (!ed) return false;
        const same = new Date(ed).toDateString() === target;
        // if same-day entry exists and either not relieved yet or relieved on same day
        return same && (!h.relievedAt || new Date(h.relievedAt).toDateString() === target);
      });
      if (conflict) {
        return res.status(400).json({ message: 'Guard is not free on that date' });
      }
    }

    // 1. Update Guard status and site and record history entry
    guard.assignmentHistory.push({ client: clientId, assignedAt: new Date() });
    guard.assignedSite = clientId;
    guard.status = 'Deployed';
    await guard.save();

    // 2. (optional) keep reference in client, still using $addToSet but schema doesn't currently have assignedGuards
    await Client.findByIdAndUpdate(clientId, {
      $addToSet: { assignedGuards: guardId }
    });

    res.json({ message: "Guard deployed successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete Guard
exports.deleteGuard = async (req, res) => {
  try {
    const guard = await Guard.findById(req.params.id);
    if (guard && guard.assignedSite) {
      // Clean up the client's assignedGuards list before deleting
      await Client.findByIdAndUpdate(guard.assignedSite, {
        $pull: { assignedGuards: guard._id }
      });
    }
    await Guard.findByIdAndDelete(req.params.id);
    res.json({ message: "Guard removed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Retrieve assignment history for a given client
exports.getHistoryByClient = async (req, res) => {
  try {
    const clientId = req.params.clientId;
    // find all guards that have history entries for this client
    const guards = await Guard.find({ 'assignmentHistory.client': clientId })
      .select('name assignmentHistory');

    // flatten to records relevant to this client
    const records = [];
    guards.forEach(g => {
      g.assignmentHistory.forEach(h => {
        if (h.client && h.client.toString() === clientId.toString()) {
          records.push({
            guardId: g._id,
            guardName: g.name,
            assignedAt: h.assignedAt,
            relievedAt: h.relievedAt
          });
        }
      });
    });

    // sort newest first by assignment date
    records.sort((a, b) => new Date(b.assignedAt) - new Date(a.assignedAt));
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Retrieve entire assignment history, optionally filtered by client-event month
exports.getAllHistory = async (req, res) => {
  try {
    const { month } = req.query; // expected format YYYY-MM
    let start, end;
    if (month) {
      const [yr, mo] = month.split('-').map(n => parseInt(n, 10));
      start = new Date(yr, mo - 1, 1);
      end = new Date(yr, mo, 1);
    }

    const guards = await Guard.find()
      .populate('assignmentHistory.client', 'clientName eventDate');

    const records = [];
    guards.forEach(g => {
      g.assignmentHistory.forEach(h => {
        if (!h.client) return;
        if (month) {
          const ev = h.client.eventDate ? new Date(h.client.eventDate) : null;
          if (!(ev && ev >= start && ev < end)) return;
        }
        records.push({
          guardId: g._id,
          guardName: g.name,
          clientName: h.client.clientName,
          eventDate: h.client.eventDate,
          assignedAt: h.assignedAt,
          relievedAt: h.relievedAt
        });
      });
    });

    records.sort((a, b) => new Date(b.assignedAt) - new Date(a.assignedAt));
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};