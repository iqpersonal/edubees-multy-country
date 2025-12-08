'use client';

import { useState, useRef } from 'react';
import { BookOpen, Upload, Camera, ArrowRight, CheckCircle, BrainCircuit, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default function AIHelperPage() {
    const [image, setImage] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<any>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImage(reader.result as string);
                setResult(null); // Reset previous result
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAnalyze = async () => {
        if (!image) return;

        setAnalyzing(true);

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2500));

        // Mock Response
        setResult({
            subject: "Mathematics / Algebra",
            confidence: 0.98,
            solution: [
                { step: 1, text: "Identify the quadratic equation: x² - 5x + 6 = 0" },
                { step: 2, text: "Find two numbers that multiply to 6 and add to -5." },
                { step: 3, text: "The numbers are -2 and -3." },
                { step: 4, text: "Factor the equation: (x - 2)(x - 3) = 0" },
                { step: 5, text: "Solve for x: x = 2 or x = 3" }
            ],
            finalAnswer: "x = 2, x = 3"
        });

        setAnalyzing(false);
    };

    const clearImage = () => {
        setImage(null);
        setResult(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="text-2xl font-bold text-primary flex items-center gap-2">
                    <BookOpen className="w-8 h-8" />
                    <span>Talimi AI</span>
                </Link>
                <Link href="/dashboard" className="text-slate-600 font-medium hover:text-primary transition">
                    Back to Dashboard
                </Link>
            </nav>

            <div className="max-w-4xl mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-full font-bold text-sm mb-4">
                        <Sparkles className="w-4 h-4" /> AI Homework Helper
                    </div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-4">Stuck on a problem?</h1>
                    <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                        Upload a photo of your homework question, and our AI tutor will break it down for you step-by-step.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 items-start">
                    {/* Upload Section */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                        <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <Camera className="w-5 h-5 text-primary" /> Upload Question
                        </h2>

                        {!image ? (
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center text-slate-400 hover:border-primary hover:text-primary hover:bg-primary/5 transition cursor-pointer h-80"
                            >
                                <Upload className="w-12 h-12 mb-4" />
                                <p className="font-bold">Click to upload</p>
                                <p className="text-sm">or drag and drop</p>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                />
                            </div>
                        ) : (
                            <div className="relative rounded-xl overflow-hidden bg-slate-900 h-80 flex items-center justify-center group">
                                <img src={image} alt="Uploaded Question" className="max-w-full max-h-full object-contain" />
                                <button
                                    onClick={clearImage}
                                    className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full hover:bg-red-500 transition"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        )}

                        <button
                            onClick={handleAnalyze}
                            disabled={!image || analyzing}
                            className={`w-full mt-6 py-4 font-bold rounded-xl transition flex items-center justify-center gap-2 ${!image
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:shadow-lg hover:shadow-purple-500/20'
                                }`}
                        >
                            {analyzing ? (
                                <>
                                    <BrainCircuit className="w-5 h-5 animate-pulse" />
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-5 h-5" />
                                    Solve with AI
                                </>
                            )}
                        </button>
                    </div>

                    {/* Result Section */}
                    <div className="space-y-6">
                        {analyzing && (
                            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center h-full flex flex-col items-center justify-center min-h-[400px]">
                                <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center text-purple-600 mb-6 relative">
                                    <BrainCircuit className="w-10 h-10 animate-pulse" />
                                    <div className="absolute inset-0 border-4 border-purple-100 rounded-full animate-ping"></div>
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 mb-2">Thinking...</h3>
                                <p className="text-slate-500">Identifying the problem and calculating steps.</p>
                            </div>
                        )}

                        {!analyzing && !result && (
                            <div className="bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8 text-center h-full flex flex-col items-center justify-center min-h-[400px] text-slate-400">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                    <ArrowRight className="w-8 h-8" />
                                </div>
                                <p>Upload an image to see the solution here.</p>
                            </div>
                        )}

                        {result && !analyzing && (
                            <div className="bg-white rounded-2xl shadow-lg border border-purple-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h2 className="text-2xl font-bold flex items-center gap-2">
                                                <CheckCircle className="w-6 h-6" /> Solved
                                            </h2>
                                            <p className="text-purple-100 text-sm mt-1">{result.subject}</p>
                                        </div>
                                        <span className="px-3 py-1 bg-white/20 rounded-full text-xs font-bold">
                                            {Math.round(result.confidence * 100)}% Confidence
                                        </span>
                                    </div>
                                </div>

                                <div className="p-6">
                                    <h3 className="font-bold text-slate-900 mb-4 text-lg">Step-by-Step Solution:</h3>
                                    <div className="space-y-4 relative">
                                        <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-slate-100"></div>
                                        {result.solution.map((step: any) => (
                                            <div key={step.step} className="relative flex gap-4">
                                                <div className="w-8 h-8 bg-white border-2 border-purple-600 rounded-full flex items-center justify-center text-purple-600 font-bold text-sm shrink-0 z-10">
                                                    {step.step}
                                                </div>
                                                <div className="bg-slate-50 rounded-xl p-4 flex-1 border border-slate-100">
                                                    <p className="text-slate-700 font-medium">{step.text}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-8 bg-green-50 border border-green-100 rounded-xl p-4 flex items-center gap-4">
                                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 shrink-0">
                                            <CheckCircle className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-green-800 text-xs font-bold uppercase tracking-wider">Final Answer</p>
                                            <p className="text-green-900 font-bold text-xl">{result.finalAnswer}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
