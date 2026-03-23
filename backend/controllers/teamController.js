const Team = require('../models/Team');
const Client = require('../models/Client');
const Equipment = require('../models/Equipment');

exports.getAllMembers = async (req, res) => {
    try {
        const { search } = req.query;
        let query = {};
        if (search) {
            const regex = new RegExp(search, 'i');
            query = {
                $or: [
                    { name: regex },
                    { phone: regex },
                    { email: regex },
                    { address: regex },
                    { designation: regex },
                    { employmentStatus: regex }
                ]
            };
        }

        let members = await Team.find(query)
            .populate('assignedSite')
            .populate('assignmentHistory.site');

        const now = new Date();
        const toUpdate = [];
        members.forEach(m => {
            if (m.status === 'Deployed' && m.assignedSite) {
                // determine date field based on model
                const site = m.assignedSite;
                let evDate;
                if (m.assignedModel === 'Client' && site.eventDate) {
                    evDate = new Date(site.eventDate);
                } else if (m.assignedModel === 'Equipment' && site.installationDate) {
                    evDate = new Date(site.installationDate);
                }
                if (evDate) {
                    evDate.setHours(0,0,0,0);
                    const today = new Date(now);
                    today.setHours(0,0,0,0);
                    if (evDate < today) {
                        m.status = 'Available';
                        m.assignedSite = null;
                        m.assignedModel = 'Client';
                        const lastEntry = m.assignmentHistory[m.assignmentHistory.length - 1];
                        if (lastEntry && !lastEntry.relievedAt) {
                            lastEntry.relievedAt = new Date();
                        }
                        toUpdate.push(m.save());
                        const prevSiteId = lastEntry ? lastEntry.site : null;
                        const prevModel = lastEntry ? lastEntry.siteModel : null;
                        if (prevSiteId && prevModel === 'Client') {
                            toUpdate.push(Client.findByIdAndUpdate(prevSiteId, {
                                $pull: { assignedTeam: m._id }
                            }));
                        } else if (prevSiteId && prevModel === 'Equipment') {
                            toUpdate.push(Equipment.findByIdAndUpdate(prevSiteId, {
                                $pull: { assignedTeam: m._id }
                            }));
                        }
                    }
                }
            }
        });
        if (toUpdate.length) await Promise.all(toUpdate);

        members = await Team.find(query)
            .populate('assignedSite')
            .populate('assignmentHistory.site');

        res.status(200).json(members || []);
    } catch (err) {
        console.error("Error in getAllMembers:", err);
        res.status(500).json({ message: "Failed to fetch members", error: err.message });
    }
};


exports.addTeamMember = async (req, res) => {
    try {
        const { name, phone, email, address, designation, employmentStatus } = req.body;
        if (!name || !phone || !email) return res.status(400).json({ message: "Name, phone and email required" });
        const member = new Team({ name, phone, email, address, designation, employmentStatus });
        await member.save();
        res.status(201).json(member);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};


exports.updateMember = async (req, res) => {
    try {
        const member = await Team.findById(req.params.id);
        if (!member) {
            return res.status(404).json({ message: "Member not found" });
        }

        const prevStatus = member.status;
        const prevSite = member.assignedSite ? member.assignedSite.toString() : null;
        const prevModel = member.assignedModel || 'Client';

        Object.assign(member, req.body);

        if ((prevStatus === 'Deployed' && member.status === 'Available') ||
            (prevSite && !member.assignedSite)) {
            const lastEntry = member.assignmentHistory[member.assignmentHistory.length - 1];
            if (lastEntry && !lastEntry.relievedAt) {
                lastEntry.relievedAt = new Date();
            }
            if (prevSite) {
                if (prevModel === 'Equipment') {
                    await Equipment.findByIdAndUpdate(prevSite, {
                        $pull: { assignedTeam: member._id }
                    });
                } else {
                    await Client.findByIdAndUpdate(prevSite, {
                        $pull: { assignedTeam: member._id }
                    });
                }
            }
        }

        await member.save();
        res.json(member);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// Ensure delete is also exported
exports.deleteMember = async (req, res) => {
    try {
        const member = await Team.findById(req.params.id);
        if (member && member.assignedSite) {
            if (member.assignedModel === 'Equipment') {
                await Equipment.findByIdAndUpdate(member.assignedSite, {
                    $pull: { assignedTeam: member._id }
                });
            } else {
                await Client.findByIdAndUpdate(member.assignedSite, {
                    $pull: { assignedTeam: member._id }
                });
            }
        }
        await Team.findByIdAndDelete(req.params.id);
        res.json({ message: "Member deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// deploy/assignment endpoints
exports.assignMember = async (req, res) => {
    const { memberId, siteId, siteType } = req.body;
    try {
        let site;
        if (siteType === 'Client') {
            site = await Client.findById(siteId);
        } else if (siteType === 'Equipment') {
            site = await Equipment.findById(siteId);
        }
        if (!site) return res.status(404).json({ message: 'Site not found' });

        const member = await Team.findById(memberId).populate('assignmentHistory.site');
        if (!member) return res.status(404).json({ message: 'Member not found' });

        // conflict check using eventDate or installationDate
        let targetDateStr;
        if (siteType === 'Client' && site.eventDate) {
            targetDateStr = new Date(site.eventDate).toDateString();
        } else if (siteType === 'Equipment' && site.installationDate) {
            targetDateStr = new Date(site.installationDate).toDateString();
        }
        if (targetDateStr) {
            const conflict = member.assignmentHistory.some(h => {
                const ed = (h.site && h.site.eventDate) || (h.site && h.site.installationDate);
                if (!ed) return false;
                const same = new Date(ed).toDateString() === targetDateStr;
                return same && (!h.relievedAt || new Date(h.relievedAt).toDateString() === targetDateStr);
            });
            if (conflict) {
                return res.status(400).json({ message: 'Member is not free on that date' });
            }
        }

        member.assignmentHistory.push({ site: siteId, siteModel: siteType, assignedAt: new Date() });
        member.assignedSite = siteId;
        member.assignedModel = siteType;
        member.status = 'Deployed';
        await member.save();
        if (siteType === 'Client') {
            await Client.findByIdAndUpdate(siteId, { $addToSet: { assignedTeam: memberId } });
        } else {
            await Equipment.findByIdAndUpdate(siteId, { $addToSet: { assignedTeam: memberId } });
        }
        res.json({ message: "Deployment successful" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// siteType should be 'Client' or 'Equipment'
exports.getHistoryBySite = async (req, res) => {
    try {
        const { siteType, siteId } = req.params;
        const queryField = `assignmentHistory.site`;
        const members = await Team.find({ [queryField]: siteId })
            .select('name assignmentHistory');
        const records = [];
        members.forEach(m => {
            m.assignmentHistory.forEach(h => {
                if (h.site && h.site.toString() === siteId.toString() && h.siteModel === siteType) {
                    records.push({
                        memberId: m._id,
                        memberName: m.name,
                        assignedAt: h.assignedAt,
                        relievedAt: h.relievedAt
                    });
                }
            });
        });
        records.sort((a,b)=> new Date(b.assignedAt)-new Date(a.assignedAt));
        res.json(records);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllHistory = async (req, res) => {
    try {
        const { month } = req.query;
        let start, end;
        if (month) {
            const [yr, mo] = month.split('-').map(n=>parseInt(n,10));
            start = new Date(yr, mo-1, 1);
            end = new Date(yr, mo, 1);
        }
        const members = await Team.find()
            .populate('assignmentHistory.site', 'clientName eventDate installationDate');
        const records = [];
        members.forEach(m => {
            m.assignmentHistory.forEach(h => {
                if (!h.site) return;
                let evDate = null;
                if (h.siteModel === 'Client') {
                    evDate = h.site.eventDate ? new Date(h.site.eventDate) : null;
                } else if (h.siteModel === 'Equipment') {
                    evDate = h.site.installationDate ? new Date(h.site.installationDate) : null;
                }
                if (month) {
                    if (!(evDate && evDate >= start && evDate < end)) return;
                }
                records.push({
                    memberId: m._id,
                    memberName: m.name,
                    siteName: h.site.clientName || h.site.name || '',
                    siteType: h.siteModel,
                    eventDate: evDate,
                    assignedAt: h.assignedAt,
                    relievedAt: h.relievedAt
                });
            });
        });
        records.sort((a,b)=> new Date(b.assignedAt)-new Date(a.assignedAt));
        res.json(records);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};