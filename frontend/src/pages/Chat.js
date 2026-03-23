import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import ChatBox from '../components/ChatBox';
import io from 'socket.io-client';
import { Paperclip, FileText, Camera, Image, Mic, X, RefreshCw, Smile, Menu } from 'lucide-react';
import Webcam from 'react-webcam';
import EmojiPicker from 'emoji-picker-react';

const socket = io('http://localhost:5000');

const Chat = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [chatLog, setChatLog] = useState([]);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [activeType, setActiveType] = useState('text');
  const fileInputRef = useRef(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState("user");
  const webcamRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const user = localStorage.getItem('userRole') || 'User';
  const notificationAudio = useRef(new Audio('/sounds/notification.mp3'));
  const scrollRef = useRef(null);

  const scrollToBottom = () => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  useEffect(() => {
    fetch('http://localhost:5000/api/chat/history')
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => {
        setChatLog(data);
        setTimeout(scrollToBottom, 100);
      })
      .catch(err => console.error("History fetch failed:", err));

    socket.on('receive_message', (newMessage) => {
      setChatLog((prev) => [...prev, newMessage]);
      setTimeout(scrollToBottom, 50);
      if (newMessage.sender !== user) {
        notificationAudio.current.play().catch(() => { });
      }
    });

    socket.on('message_deleted', (deletedId) => {
      setChatLog((prev) => prev.filter(msg => msg._id !== deletedId));
    });

    return () => {
      socket.off('receive_message');
      socket.off('message_deleted');
    };
  }, [user]);

  const sendMessage = (type = 'text', content = message, url = null) => {
    if (content.trim() || type !== 'text' || url) {
      const msgData = {
        sender: user,
        role: user,
        text: content,
        messageType: type,
        fileUrl: url,
        timestamp: new Date()
      };
      socket.emit('send_message', msgData);
      setMessage('');
      setShowAttachMenu(false);
      setShowEmojiPicker(false);
    }
  };

  const onEmojiClick = (emojiData) => {
    setMessage((prev) => prev + emojiData.emoji);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mpeg' });
        const base64Audio = await convertToBase64(audioBlob);
        sendMessage('audio', 'Voice Note', base64Audio);
        stream.getTracks().forEach(track => track.stop());
        setAudioModalOpen(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setShowAttachMenu(false);
    } catch (err) {
      alert("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleIconClick = (type, label) => {
    setActiveType(type);
    if (label === 'Camera') {
      setIsCameraOpen(true);
      setShowAttachMenu(false);
    } else if (label === 'Audio') {
      setAudioModalOpen(true);
      setIsRecording(false);
      setShowAttachMenu(false);
    } else {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const base64 = await convertToBase64(file);
      sendMessage(activeType, file.name, base64);
      e.target.value = null;
      setShowAttachMenu(false);
    }
  };

  const capturePhoto = async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      sendMessage('image', `camera-${Date.now()}.jpg`, imageSrc);
      setIsCameraOpen(false);
    }
  };

  const handleDelete = async (messageId) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      const response = await fetch(`http://localhost:5000/api/chat/delete/${messageId}`, { method: 'DELETE' });
      if (response.ok) {
        setChatLog(prev => prev.filter(msg => msg._id !== messageId));
        socket.emit('delete_message', messageId);
      }
    } catch (err) { console.error(err); }
  };

  const attachOptions = [
    { label: 'Document', icon: <FileText size={20} />, color: 'bg-indigo-500', type: 'document' },
    { label: 'Camera', icon: <Camera size={20} />, color: 'bg-pink-500', type: 'image' },
    { label: 'Gallery', icon: <Image size={20} />, color: 'bg-purple-500', type: 'image' },
    { label: 'Audio', icon: <Mic size={20} />, color: 'bg-orange-500', type: 'audio' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 left-0 z-[150] w-64 bg-white border-r transform transition-transform duration-300 lg:translate-x-0 lg:sticky lg:top-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Sidebar />
      </aside>

      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-[140] lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      <main className="flex-1 flex flex-col h-full w-full relative min-w-0">

        {/* MODALS */}
        {audioModalOpen && (
          <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-[200] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center animate-pulse shadow-[0_0_40px_rgba(220,38,38,0.5)] mb-6">
              <Mic size={40} className="text-white" />
            </div>
            <h2 className="text-white text-2xl font-black uppercase tracking-widest mb-4">
              {isRecording ? 'Recording...' : 'Ready to record'}
            </h2>
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="bg-white text-slate-900 px-12 py-4 rounded-2xl font-black uppercase tracking-widest shadow-2xl active:scale-95 transition-all"
              >
                Start Recording
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="bg-white text-slate-900 px-12 py-4 rounded-2xl font-black uppercase tracking-widest shadow-2xl active:scale-95 transition-all"
              >
                Stop & Send
              </button>
            )}
          </div>
        )}

        {isCameraOpen && (
          <div className="fixed inset-0 bg-black z-[200] flex flex-col items-center justify-center p-6">
            <div className="relative w-full max-w-2xl aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20">
              <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" videoConstraints={{ facingMode: facingMode }} className="w-full h-full object-cover" />
              <button onClick={() => setFacingMode(f => f === "user" ? "environment" : "user")} className="absolute top-4 right-4 bg-black/40 p-3 rounded-full text-white backdrop-blur-md">
                <RefreshCw size={24} />
              </button>
            </div>
            <div className="flex gap-10 mt-10 items-center">
              <button onClick={() => setIsCameraOpen(false)} className="text-white font-black uppercase tracking-widest text-xs">Close</button>
              <button onClick={capturePhoto} className="w-20 h-20 bg-white rounded-full border-8 border-white/30 shadow-2xl active:scale-90 transition-transform" />
              <div className="w-12" />
            </div>
          </div>
        )}

        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept={activeType === 'image' ? 'image/*' : activeType === 'audio' ? 'audio/*' : '*/*'} />

        {/* HEADER */}
        <div className="flex justify-between items-center p-4 md:p-6 lg:p-10 pb-0 mb-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-slate-900 text-white rounded-lg">
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-3xl md:text-5xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                live <span className="text-red-600">chat</span>
              </h1>              <p className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-widest">
                Secured Channel <span className="text-green-500 ml-2">● Live</span>
              </p>
            </div>
          </div>
          <div className="hidden sm:block bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100 font-bold text-xs text-red-600">SOUND ON 🔊</div>
        </div>

        {/* CHAT LOG AREA */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 pr-2 scrollbar-hide relative">
          <ChatBox chatLog={chatLog} currentUser={user} onDelete={handleDelete} />
          <div ref={scrollRef} />
        </div>

        {/* BOTTOM INPUT CONTAINER */}
        <div className="relative p-4 md:p-10 pt-2">

          {/* EMOJI PICKER - Responsive logic included */}
          {showEmojiPicker && (
            <div className="absolute bottom-[100%] left-4 md:left-14 z-[100] mb-4 shadow-2xl rounded-2xl overflow-hidden">
              <EmojiPicker
                onEmojiClick={onEmojiClick}
                width={window.innerWidth < 640 ? 280 : 350}
                height={400}
                previewConfig={{ showPreview: false }}
              />
            </div>
          )}

          {/* ATTACHMENT MENU */}
          {showAttachMenu && (
            <div className="absolute bottom-[100%] left-4 md:left-10 z-[90] mb-4 bg-white p-4 rounded-[2rem] shadow-2xl border border-slate-100 grid grid-cols-2 gap-6 animate-bounce-in">
              {attachOptions.map((opt) => (
                <button key={opt.label} onClick={() => handleIconClick(opt.type, opt.label)} className="flex flex-col items-center gap-2 group">
                  <div className={`${opt.color} text-white p-4 rounded-full shadow-lg group-hover:scale-110 transition-transform`}>
                    {opt.icon}
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{opt.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* MAIN INPUT BAR */}
          <div className="flex gap-2 md:gap-4 bg-white p-3 md:p-4 rounded-[1.5rem] md:rounded-[2rem] shadow-xl border border-slate-100 items-center">
            <button
              onClick={() => { setShowAttachMenu(!showAttachMenu); setShowEmojiPicker(false); }}
              className={`p-2 rounded-full transition-all ${showAttachMenu ? 'bg-slate-800 text-white rotate-45' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              {showAttachMenu ? <X size={24} /> : <Paperclip size={24} />}
            </button>

            {/* Emoji Button - Fixed visibility for mobile */}
            <button
              type="button"
              onClick={() => { setShowEmojiPicker(!showEmojiPicker); setShowAttachMenu(false); }}
              className={`p-2 rounded-full transition-all ${showEmojiPicker ? 'text-red-600 bg-red-50' : 'text-slate-400 hover:bg-slate-100'}`}
            >
              <Smile size={24} />
            </button>

            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              onFocus={() => { setShowEmojiPicker(false); setShowAttachMenu(false); }}
              placeholder="Type update..."
              className="flex-1 py-2 outline-none text-slate-700 font-medium text-sm md:text-base min-w-0"
            />

            <button
              onClick={() => sendMessage()}
              className="bg-red-600 hover:bg-slate-900 text-white px-6 md:px-10 py-3 md:py-4 rounded-xl md:rounded-2xl font-black transition-all transform active:scale-95 shadow-lg shadow-red-200 text-xs md:text-sm"
            >
              SEND
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Chat;