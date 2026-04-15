'use client';

import { useState } from 'react';
import { BookOpen, BrainCircuit, CheckCircle, ArrowRight, Trophy, RefreshCw, Sparkles } from 'lucide-react';
import Link from 'next/link';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

interface Question {
    id: number;
    text: string;
    options: string[];
    correctAnswer: number;
}

interface QuizResult {
    score: number;
    total: number;
}

export default function QuizPage() {
    const [subject, setSubject] = useState<string>('');
    const [generating, setGenerating] = useState(false);
    const [quiz, setQuiz] = useState<Question[] | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<number[]>([]);
    const [result, setResult] = useState<QuizResult | null>(null);

    const subjects = [
        { id: 'math', name: 'Mathematics', icon: '📐' },
        { id: 'physics', name: 'Physics', icon: '⚛️' },
        { id: 'chemistry', name: 'Chemistry', icon: '🧪' },
        { id: 'biology', name: 'Biology', icon: '🧬' },
        { id: 'english', name: 'English', icon: '📚' },
        { id: 'social-science', name: 'Social Science', icon: '🌍' },
    ];

    const generateQuiz = async () => {
        if (!subject) return;
        setGenerating(true);
        setQuiz(null);
        setResult(null);
        setCurrentQuestion(0);
        setAnswers([]);

        try {
            const response = await fetch(`${API_BASE_URL}/generate-quiz?subject=${subject}&difficulty=medium`);
            if (!response.ok) throw new Error('Failed to generate quiz');

            const data = await response.json();
            setQuiz(data);
        } catch (error) {
            console.error('Error generating quiz:', error);
            alert('Failed to generate quiz. Please try again.');
        } finally {
            setGenerating(false);
        }
    };

    const handleAnswer = (optionIndex: number) => {
        const newAnswers = [...answers];
        newAnswers[currentQuestion] = optionIndex;
        setAnswers(newAnswers);
    };

    const nextQuestion = () => {
        if (quiz && currentQuestion < quiz.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        } else {
            calculateResult();
        }
    };

    const calculateResult = () => {
        if (!quiz) return;
        let score = 0;
        quiz.forEach((q, index) => {
            if (answers[index] === q.correctAnswer) {
                score++;
            }
        });
        setResult({ score, total: quiz.length });
    };

    return (
        <main className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="w-full py-6 px-8 flex justify-between items-center bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="text-2xl font-bold text-primary flex items-center gap-2">
                    <img src="/logo.png" alt="EduBees" className="w-8 h-8" />
                    <span>EduBees AI</span>
                </Link>
                <Link href="/dashboard" className="text-slate-600 font-medium hover:text-primary transition">
                    Back to Dashboard
                </Link>
            </nav>

            <div className="max-w-3xl mx-auto px-4 py-12">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full font-bold text-sm mb-4">
                        <BrainCircuit className="w-4 h-4" /> AI Quiz Generator
                    </div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-4">Test Your Knowledge</h1>
                    <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                        Select a subject and let our AI generate a personalized quiz for you.
                    </p>
                </div>

                {!quiz && !result ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                        <h2 className="font-bold text-slate-900 mb-6 text-xl">Choose a Subject</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                            {subjects.map((sub) => (
                                <button
                                    key={sub.id}
                                    onClick={() => setSubject(sub.id)}
                                    className={`p-6 rounded-xl border-2 transition flex flex-col items-center gap-3 ${subject === sub.id
                                        ? 'border-primary bg-primary/5 text-primary'
                                        : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 text-slate-600'
                                        }`}
                                >
                                    <span className="text-3xl">{sub.icon}</span>
                                    <span className="font-bold">{sub.name}</span>
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={generateQuiz}
                            disabled={!subject || generating}
                            className={`w-full py-4 font-bold rounded-xl transition flex items-center justify-center gap-2 ${!subject
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-primary text-white hover:bg-primary-dark shadow-lg shadow-primary/20'
                                }`}
                        >
                            {generating ? (
                                <>
                                    <Sparkles className="w-5 h-5 animate-spin" />
                                    Generating Quiz...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-5 h-5" />
                                    Generate Quiz
                                </>
                            )}
                        </button>
                    </div>
                ) : result ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center animate-in zoom-in duration-300">
                        <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-600 mx-auto mb-6">
                            <Trophy className="w-12 h-12" />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-900 mb-2">Quiz Completed!</h2>
                        <p className="text-slate-600 mb-8">You scored</p>

                        <div className="text-6xl font-black text-primary mb-8">
                            {result.score} <span className="text-2xl text-slate-400 font-medium">/ {result.total}</span>
                        </div>

                        <div className="flex gap-4 justify-center">
                            <button
                                onClick={() => { setQuiz(null); setResult(null); }}
                                className="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition flex items-center gap-2"
                            >
                                <RefreshCw className="w-5 h-5" /> Try Another
                            </button>
                            <Link href="/dashboard">
                                <button className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition">
                                    Back to Dashboard
                                </button>
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                        <div className="flex justify-between items-center mb-8">
                            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                                Question {currentQuestion + 1} of {quiz!.length}
                            </span>
                            <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
                                {subjects.find(s => s.id === subject)?.name}
                            </span>
                        </div>

                        <h2 className="text-2xl font-bold text-slate-900 mb-8 leading-relaxed">
                            {quiz![currentQuestion].text}
                        </h2>

                        <div className="space-y-3 mb-8">
                            {quiz![currentQuestion].options.map((option, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleAnswer(index)}
                                    className={`w-full p-4 rounded-xl text-left font-medium transition border-2 ${answers[currentQuestion] === index
                                        ? 'border-primary bg-primary/5 text-primary'
                                        : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 text-slate-600'
                                        }`}
                                >
                                    <span className="inline-block w-8 font-bold opacity-50">{String.fromCharCode(65 + index)}.</span>
                                    {option}
                                </button>
                            ))}
                        </div>

                        <div className="flex justify-end">
                            <button
                                onClick={nextQuestion}
                                disabled={answers[currentQuestion] === undefined}
                                className={`px-8 py-3 font-bold rounded-xl transition flex items-center gap-2 ${answers[currentQuestion] === undefined
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-primary text-white hover:bg-primary-dark shadow-lg shadow-primary/20'
                                    }`}
                            >
                                {currentQuestion === quiz!.length - 1 ? "Finish Quiz" : "Next Question"}
                                <ArrowRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
