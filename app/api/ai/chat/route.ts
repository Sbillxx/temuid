import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        const { prompt, history, type } = await req.json();

        // Ollama Default Endpoint
        const OLLAMA_URL = "http://127.0.0.1:11434/api/chat";

        // System Prompt berdasarkan tipe request
        let systemPrompt = "You are a helpful meeting assistant for a video conferencing app called TemuID. ";

        if (type === "summary") {
            systemPrompt += "Your task is to summarize the provided chat history into clear, concise bullet points of the main topics discussed and decisions made. Use professional Indonesian language.";
        } else {
            systemPrompt += "Answer the user's questions about the meeting or general topics accurately and concisely. Use the same language as the user.";
        }

        const messages = [
            { role: "system", content: systemPrompt },
            ...history.map((h: any) => ({
                role: h.sender === "AI" ? "assistant" : "user",
                content: h.message
            })),
            { role: "user", content: prompt }
        ];

        const response = await fetch(OLLAMA_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "qwen2.5",
                messages: messages,
                stream: false, // Kita buat non-streaming dulu biar simpel pengolahannya di awal
            }),
        });

        if (!response.ok) {
            throw new Error(`Ollama error: ${response.statusText}`);
        }

        const data = await response.json();
        return NextResponse.json({
            message: data.message.content,
            status: "success"
        });

    } catch (error: any) {
        console.error("AI API Error:", error);
        return NextResponse.json(
            { error: "Gagal kontak AI Lokal. Pastikan Ollama udah jalan bro!", details: error.message },
            { status: 500 }
        );
    }
}
