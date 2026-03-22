'use client'

import { FileText, Loader2, Sparkles } from "lucide-react"
import { Dispatch, SetStateAction, useEffect, useState } from "react"
import UploadForm from "./UploadForm";


export default function Sidebar({ isTyping, isUploading, setIsUploading }: { isTyping: boolean, isUploading: boolean, setIsUploading: Dispatch<SetStateAction<boolean>> }) {
    const [documents, setDocuments] = useState<{ name: string, status: string }[]>([]);

    // already uploaded documents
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

    // processing the current docuemtn, will take time if file large
    useEffect(() => {
        const processingDocs = documents.filter(d => d.status === "processing");
        if (processingDocs.length === 0) return;

        const interval = setInterval(() => {
            fetchDocuments();
        }, 3000);

        return () => clearInterval(interval);
    }, [documents]);

    return (
        <aside className="w-80 border-r border-white/5 bg-black/20 backdrop-blur-xl flex flex-col z-10">
            <div className="p-6 border-b border-white/5">
                <h1 className="text-xl font-bold flex items-center gap-2 text-white/90">
                    <Sparkles className="w-5 h-5 text-blue-500 animate-pulse" />
                    InsightDocs
                </h1>
                <p className="text-[11px] text-zinc-500 mt-1 font-medium tracking-widest uppercase">High-Performance RAG</p>
            </div>

            <UploadForm setDocuments={setDocuments} isTyping={isTyping} isUploading={isUploading} setIsUploading={setIsUploading} />

            <DocumentList documents={documents} />
        </aside>
    )
}

function DocumentList({ documents }: { documents: { name: string, status: string }[] }) {
    return (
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
    )
}