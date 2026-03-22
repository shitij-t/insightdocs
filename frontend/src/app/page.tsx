"use client";

import { useState, useRef, useEffect } from "react";
import { UploadCloud, FileText, Send, Sparkles, Loader2, Bot, User } from "lucide-react";

type Message = { role: "user" | "ai"; content: string };

export default function Home() {
  const [documents, setDocuments] = useState<{ name: string, status: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    { role: "ai", content: "Hello! I am connected to your local vectors. Upload a document to start chatting." }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Fetch existing documents
  const fetchDocuments = async () => {
    try {
      const res = await fetch("http://localhost:8000/v1/documents/");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents);
      }
    } catch (error) {
      console.error("Failed to fetch documents:", error);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  useEffect(() => {
    const processingDocs = documents.filter(d => d.status === "processing");
    if (processingDocs.length === 0) return;

    const interval = setInterval(() => {
      fetchDocuments();
    }, 3000);

    return () => clearInterval(interval);
  }, [documents]);

  // Auto-scroll to bottom of chat
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle File Uploads
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:8000/v1/documents/", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setDocuments(prev => [{ name: file.name, status: "processing" }, ...prev]);
      } else {
        alert("Upload failed! Check backend logs.");
      }
    } catch (error) {
      console.error(error);
      alert("Network error connecting to backend.");
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Chat Submit & Streaming Response
  const handleChat = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping || isUploading) return;

    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsTyping(true);

    try {
      const response = await fetch("http://localhost:8000/v1/chat/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Chat request failed");
      }

      // Add a placeholder AI message that we will append to
      setMessages(prev => [...prev, { role: "ai", content: "" }]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const textChunk = decoder.decode(value, { stream: true });

        // Update the very last message in the array with the new chunk
        setMessages(prev => {
          const newMessages = [...prev];
          const lastIndex = newMessages.length - 1;
          newMessages[lastIndex] = {
            ...newMessages[lastIndex],
            content: newMessages[lastIndex].content + textChunk
          };
          return newMessages;
        });
      }
    } catch (error) {
      console.error(error);
      alert("Error contacting the AI engine.");
      setMessages(prev => [...prev, { role: "ai", content: "Sorry, I lost connection to the local engine!" }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-screen w-full font-sans overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black text-zinc-50">

      {/* LEFT SIDEBAR: Document Management */}
      <aside className="w-80 border-r border-white/5 bg-black/20 backdrop-blur-xl flex flex-col z-10">
        <div className="p-6 border-b border-white/5">
          <h1 className="text-xl font-bold flex items-center gap-2 text-white/90">
            <Sparkles className="w-5 h-5 text-blue-500 animate-pulse" />
            InsightDocs
          </h1>
          <p className="text-[11px] text-zinc-500 mt-1 font-medium tracking-widest uppercase">High-Performance RAG</p>
        </div>

        {/* Upload Zone */}
        <div className="p-4 relative group">
          <input
            type="file"
            accept=".pdf,.txt"
            onChange={handleFileUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            disabled={isUploading || isTyping}
          />
          <div className={`relative overflow-hidden border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-2 transition-all duration-300 ${isUploading ? 'bg-blue-500/10 border-blue-500/50' : 'border-white/10 bg-white/5 group-hover:border-blue-500/50 group-hover:bg-blue-500/10'}`}>
            {isUploading ? (
              <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
            ) : (
              <UploadCloud className="w-8 h-8 text-zinc-400 group-hover:text-blue-400 transition-colors" />
            )}
            <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors">
              {isUploading ? "Embedding visually..." : "Drop PDF/TXT here"}
            </span>
          </div>
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <h2 className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-4">Knowledge Base</h2>
          {documents.length === 0 ? (
            <div className="text-center p-4 rounded-lg border border-dashed border-white/10 bg-white/5">
              <p className="text-xs text-zinc-500 font-medium">No documents yet.</p>
            </div>
          ) : (
            documents.map((doc, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-3 p-3 rounded-lg bg-white/5 transition-all border border-white/5 shadow-sm animate-in fade-in slide-in-from-left-4 duration-500 ${doc.status === 'processing' ? 'opacity-75 cursor-wait' : 'hover:bg-white/10 cursor-pointer hover:scale-[1.02]'}`}
                style={{ animationDelay: `${idx * 100}ms`, animationFillMode: 'both' }}
              >
                <div className={`w-8 h-8 rounded flex items-center justify-center ${doc.status === 'processing' ? 'bg-amber-500/20 text-amber-500' : (doc.status === 'error' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-400')}`}>
                  {doc.status === 'processing' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm truncate font-medium text-zinc-300">{doc.name}</span>
                  {doc.status === 'processing' && <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider mt-0.5">Scanning...</span>}
                  {doc.status === 'error' && <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider mt-0.5">Failed</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* MAIN CHAT AREA */}
      <main className="flex-1 flex flex-col relative bg-transparent">
        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 scroll-smooth">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 ${msg.role === "user" ? "self-end max-w-2xl" : "self-start max-w-3xl"}`}
            >
              {/* Avatar */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${msg.role === "user" ? "bg-gradient-to-br from-blue-500 to-indigo-600 text-white order-2" : "bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 text-emerald-400"}`}>
                {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              {/* Bubble */}
              <div className={`p-5 rounded-2xl shadow-xl backdrop-blur-sm ${msg.role === "user" ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-tr-sm border border-blue-500/50" : "bg-zinc-900/80 border border-white/10 text-zinc-200 rounded-tl-sm"}`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
                {msg.role === "ai" && idx === messages.length - 1 && isTyping && (
                  <span className="inline-block w-2 h-4 ml-1 bg-emerald-400 animate-pulse align-middle rounded-sm"></span>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Bar */}
        <div className="p-6 bg-gradient-to-t from-zinc-950 via-zinc-950 to-transparent pt-12">
          <form onSubmit={handleChat} className="max-w-4xl mx-auto relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isTyping}
              placeholder="Ask the engine anything..."
              className="relative w-full bg-zinc-900/90 backdrop-blur-xl border border-white/10 rounded-full px-8 py-5 pr-16 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all disabled:opacity-50 text-base shadow-2xl"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="absolute right-3 top-3 p-3 rounded-full bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 transition-all text-white shadow-lg hover:shadow-blue-500/25 hover:scale-105 active:scale-95"
            >
              <Send className="w-5 h-5 ml-0.5" />
            </button>
          </form>
        </div>
      </main>

    </div>
  );
}
