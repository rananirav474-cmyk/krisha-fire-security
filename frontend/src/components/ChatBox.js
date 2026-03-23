import React, { useEffect, useRef } from 'react';
import { Trash2, FileText, Mic } from 'lucide-react';

const ChatBox = ({ chatLog, currentUser, onDelete }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  const renderMessageContent = (msg) => {
    const isMe = msg.sender === currentUser;

    switch (msg.messageType) {
      case 'image':
        return (
          <div className="flex flex-col gap-1">
            <div className="max-w-[240px] rounded-xl overflow-hidden border border-white/20 shadow-sm bg-black/5">
              <img 
                src={msg.fileUrl} 
                alt="Shared content" 
                className="w-full h-auto block cursor-pointer"
                onClick={() => {
                  const win = window.open();
                  win.document.write(`<img src="${msg.fileUrl}" style="max-width:100%">`);
                }}
                onError={(e) => { e.target.src = 'https://via.placeholder.com/150?text=Error+Loading+Image'; }}
              />
            </div>
            <span className={`text-[10px] font-bold uppercase ${isMe ? 'text-red-200' : 'text-slate-400'}`}>{msg.text}</span>
          </div>
        );

      case 'audio':
        return (
          <div className={`flex items-center gap-2 p-2 rounded-xl border ${isMe ? 'bg-red-700 border-red-500' : 'bg-slate-100 border-slate-200'}`}>
            <div className={`${isMe ? 'text-white' : 'text-red-600'}`}>
              <Mic size={18} />
            </div>
            <audio controls className={`h-8 w-44 ${isMe ? 'filter invert brightness-200' : ''}`}>
              <source src={msg.fileUrl} type="audio/mpeg" />
            </audio>
          </div>
        );

      case 'document':
        return (
          <a 
            href={msg.fileUrl} 
            download={msg.text}
            className={`flex items-center gap-3 p-3 rounded-xl transition-all border max-w-[240px] ${
              isMe ? 'bg-red-700 border-red-500 hover:bg-red-800' : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText size={20} className={isMe ? 'text-white' : 'text-red-600'} />
            <div className="flex flex-col overflow-hidden">
              <span className={`text-xs font-black truncate tracking-tighter ${isMe ? 'text-white' : 'text-slate-700'}`}>
                {msg.text}
              </span>
              <span className={`text-[9px] uppercase font-bold ${isMe ? 'text-red-200' : 'text-slate-400'}`}>
                Download File
              </span>
            </div>
          </a>
        );

      default:
        return <p className="text-sm font-bold leading-relaxed">{msg.text}</p>;
    }
  };

  return (
    <div className="flex-1 bg-slate-50 rounded-[2rem] shadow-inner border border-slate-100 p-6 overflow-y-auto mb-4 space-y-6 min-h-[450px]">
      {chatLog.length === 0 ? (
        <div className="flex items-center justify-center h-full text-slate-300 italic">
          No messages yet. Start the conversation...
        </div>
      ) : (
        chatLog.map((msg, i) => {
          const isMe = msg.sender === currentUser;
          
          return (
            <div 
              key={msg._id || i} 
              className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`relative max-w-[75%] group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 px-2">
                  {isMe ? 'You' : msg.sender} {msg.role === 'Boss' && '⭐'}
                </span>

                <div className="flex items-center gap-2">
                  {isMe && (
                    <button 
                      onClick={() => onDelete(msg._id)}
                      className="p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}

                  <div className={`p-3 shadow-sm ${
                    isMe 
                    ? 'bg-red-600 text-white rounded-2xl rounded-tr-none' 
                    : 'bg-white text-slate-800 rounded-2xl rounded-tl-none border border-slate-200'
                  }`}>
                    {renderMessageContent(msg)}
                  </div>
                </div>
                
                <p className="text-[9px] text-slate-400 mt-1 px-1 font-bold italic">
                   {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "Sending..."}
                </p>
              </div>
            </div>
          );
        })
      )}
      <div ref={scrollRef} />
    </div>
  );
};

export default ChatBox;