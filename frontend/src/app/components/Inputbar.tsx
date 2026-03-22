'use client'

import { Send } from "lucide-react"
import { Dispatch, SetStateAction, useState } from "react";

type Message = { role: "user" | "ai"; content: string };

type InputbarProps = {
    isTyping: boolean,
    isUploading: boolean,
    setMessages: Dispatch<SetStateAction<Message[]>>,
    setIsTyping: Dispatch<SetStateAction<boolean>>,
}

export default function Inputbar({ isTyping, isUploading, setMessages, setIsTyping }: InputbarProps) {

    const [input, setInput] = useState("")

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

            setMessages(prev => [...prev, { role: "ai", content: "" }]);

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const textChunk = decoder.decode(value, { stream: true });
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
        <div className="p-6 bg-linear-to-t from-zinc-950 via-zinc-950 to-transparent pt-12">
            <form onSubmit={handleChat} className="max-w-4xl mx-auto relative group">
                <div className="absolute -inset-1 bg-linear-to-r from-blue-600 to-indigo-600 rounded-full blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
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
    )
}