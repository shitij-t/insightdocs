"use client";

import { useState, useRef, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Inputbar from "./components/Inputbar";
import Chat from "./components/Chat";

type Message = { role: "user" | "ai"; content: string };

export default function Home() {
  const [isUploading, setIsUploading] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    { role: "ai", content: "Hello! I am connected to your local vectors. Upload a document to start chatting." }
  ]);

  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex h-screen w-full font-sans overflow-hidden bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black text-zinc-50">
      <Sidebar isTyping={isTyping} isUploading={isUploading} setIsUploading={setIsUploading} />
      <main className="flex-1 flex flex-col relative bg-transparent">
        <Chat messages={messages} messagesEndRef={messagesEndRef} isTyping={isTyping} />
        <Inputbar isTyping={isTyping} isUploading={isUploading} setIsTyping={setIsTyping} setMessages={setMessages} />
      </main>

    </div>
  );
}
