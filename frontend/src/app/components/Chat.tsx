import { User, Bot } from "lucide-react";
import { RefObject } from "react";

type Message = { role: "user" | "ai"; content: string };

export default function Chat({ messages, messagesEndRef, isTyping }: {
    messages: Message[],
    messagesEndRef: RefObject<HTMLDivElement | null>,
    isTyping: boolean
}) {
    return (<div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 scroll-smooth">
        {messages.map((msg, idx) => (
            <div
                key={idx}
                className={`flex gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 ${msg.role === "user" ? "self-end max-w-2xl" : "self-start max-w-3xl"}`}
            >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${msg.role === "user" ? "bg-linear-to-br from-blue-500 to-indigo-600 text-white order-2" : "bg-linear-to-br from-zinc-800 to-zinc-900 border border-white/10 text-emerald-400"}`}>
                    {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                <div className={`p-5 rounded-2xl shadow-xl backdrop-blur-sm ${msg.role === "user" ? "bg-linear-to-br from-blue-600 to-blue-700 text-white rounded-tr-sm border border-blue-500/50" : "bg-zinc-900/80 border border-white/10 text-zinc-200 rounded-tl-sm"}`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
                    {msg.role === "ai" && idx === messages.length - 1 && isTyping && (
                        <span className="inline-block w-2 h-4 ml-1 bg-emerald-400 animate-pulse align-middle rounded-sm"></span>
                    )}
                </div>
            </div>
        ))}
        <div ref={messagesEndRef} className="h-4" />
    </div>)
}