
import React, { useState, useRef, useEffect } from 'react';
import { TechSupportSession } from './services/geminiService';
import { Message, Attachment, AppState } from './types';

// Icons for the UI
const Logo = () => (
  <div className="flex items-center gap-2">
    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
      <i className="fas fa-microchip text-white text-xl"></i>
    </div>
    <span className="font-bold text-xl tracking-tight text-slate-800">TechFix <span className="text-indigo-600">AI</span></span>
  </div>
);

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'model',
      text: "Hello! I'm TechFix AI. What seems to be the problem with your device today? You can describe it, upload a file, or send me a photo.",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [session] = useState(() => new TechSupportSession());
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Fixed: Explicitly typed 'file' as File to resolve 'unknown' type errors on lines 53, 55, 56, and 59
    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setAttachments(prev => [...prev, {
          type: file.type.startsWith('image/') ? 'image' : 'file',
          data: base64,
          mimeType: file.type,
          name: file.name
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const openCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access denied", err);
      setIsCameraOpen(false);
      alert("Please grant camera permissions to capture a photo.");
    }
  };

  const closeCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream;
    stream?.getTracks().forEach(track => track.stop());
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const data = canvasRef.current.toDataURL('image/png');
        setAttachments(prev => [...prev, {
          type: 'image',
          data: data,
          mimeType: 'image/png',
          name: 'Captured Photo'
        }]);
        closeCamera();
      }
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() && attachments.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      attachments: [...attachments],
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
      const response = await session.sendMessage(userMessage.text, userMessage.attachments);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto bg-white shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="px-6 py-4 border-b border-slate-100 flex items-center justify-between glass z-10 sticky top-0">
        <Logo />
        <div className="flex items-center gap-4">
          <button 
            onClick={() => window.location.reload()}
            className="text-slate-400 hover:text-indigo-600 transition-colors"
            title="Reset Chat"
          >
            <i className="fas fa-undo-alt"></i>
          </button>
          <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold uppercase tracking-wider border border-emerald-100">
            System Online
          </span>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar bg-slate-50/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[85%] sm:max-w-[70%] ${msg.role === 'user' ? 'order-1' : 'order-2'}`}>
              <div className={`p-4 rounded-2xl shadow-sm ${
                msg.role === 'user' 
                  ? 'chat-bubble-user text-white rounded-tr-none' 
                  : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none'
              }`}>
                {msg.text && (
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                    {msg.text}
                  </div>
                )}
                
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {msg.attachments.map((att, i) => (
                      <div key={i} className="relative group">
                        {att.type === 'image' ? (
                          <img 
                            src={att.data} 
                            alt="attachment" 
                            className="w-32 h-32 object-cover rounded-lg border border-white/20 shadow-md"
                          />
                        ) : (
                          <div className="flex items-center gap-2 p-2 bg-white/10 rounded-lg border border-white/20">
                            <i className="fas fa-file-pdf text-red-400"></i>
                            <span className="text-xs truncate max-w-[100px]">{att.name}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                <div className={`text-[10px] mt-2 opacity-60 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
              <span className="text-xs font-medium text-slate-400">Analyzing diagnostics...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Section */}
      <footer className="p-4 bg-white border-t border-slate-100 shadow-2xl z-20">
        {/* Attachment Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4 p-2 bg-slate-50 rounded-xl border border-slate-100">
            {attachments.map((att, i) => (
              <div key={i} className="relative group">
                {att.type === 'image' ? (
                  <img src={att.data} alt="preview" className="w-16 h-16 object-cover rounded-lg border border-slate-200" />
                ) : (
                  <div className="w-16 h-16 flex items-center justify-center bg-white rounded-lg border border-slate-200">
                    <i className="fas fa-file-alt text-indigo-400 text-xl"></i>
                  </div>
                )}
                <button 
                  onClick={() => removeAttachment(i)}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-red-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
              title="Upload PDF or Image"
            >
              <i className="fas fa-paperclip text-lg"></i>
            </button>
            <button
              type="button"
              onClick={openCamera}
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
              title="Capture Photo"
            >
              <i className="fas fa-camera text-lg"></i>
            </button>
          </div>

          <div className="flex-1 w-full relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your computer or phone problem..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm sm:text-base pr-12"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || (!input.trim() && attachments.length === 0)}
            className="w-full sm:w-auto px-6 py-3 bg-indigo-600 text-white rounded-2xl font-semibold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:bg-slate-300 disabled:shadow-none transition-all flex items-center justify-center gap-2"
          >
            <span>Fix it</span>
            <i className="fas fa-bolt"></i>
          </button>
        </form>
      </footer>

      {/* Hidden elements */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
        accept="image/*,.pdf,.txt"
        multiple
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Camera Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl overflow-hidden max-w-lg w-full shadow-2xl flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-slate-800">Capture Device Issue</h3>
              <button onClick={closeCamera} className="text-slate-400 hover:text-red-500">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>
            <div className="p-6 flex justify-center gap-4">
              <button 
                onClick={capturePhoto}
                className="w-16 h-16 bg-indigo-600 text-white rounded-full shadow-xl shadow-indigo-200 flex items-center justify-center hover:bg-indigo-700 transition-all border-4 border-white active:scale-95"
              >
                <i className="fas fa-camera text-2xl"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
