'use client'

import { Loader2, UploadCloud } from "lucide-react";
import { Dispatch, SetStateAction, useState } from "react";



export default function UploadForm({ setDocuments, isTyping, isUploading, setIsUploading }: {
    setDocuments: Dispatch<SetStateAction<{
        name: string;
        status: string;
    }[]>>, isTyping: boolean,
    isUploading: boolean,
    setIsUploading: Dispatch<SetStateAction<boolean>>
}) {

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
    return (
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
    )
}