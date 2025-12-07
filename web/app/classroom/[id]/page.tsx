'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare, Share, MoreVertical, Users, Send } from 'lucide-react';
import Link from 'next/link';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import {
    LocalUser,
    RemoteUser,
    useJoin,
    useLocalCameraTrack,
    useLocalMicrophoneTrack,
    usePublish,
    useRemoteUsers,
    AgoraRTCProvider,
    useRTCClient,
} from 'agora-rtc-react';
import AgoraRTC from 'agora-rtc-sdk-ng';

// --- Agora Config ---
// In a real app, fetch these securely. Here we use the token endpoint.
const APP_ID = process.env.NEXT_PUBLIC_AGORA_APP_ID || '5fd62c3b6dee4677a1b25e47b0d52e6b'; // Fallback if env not loaded

interface Message {
    id: string;
    text: string;
    senderName: string;
    senderId: string;
    timestamp: any;
}

export default function ClassroomPage() {
    // Create Agora Client
    const client = useRTCClient(AgoraRTC.createClient({ codec: 'vp8', mode: 'rtc' }) as any);

    return (
        <AgoraRTCProvider client={client}>
            <ClassroomContent />
        </AgoraRTCProvider>
    );
}

function ClassroomContent() {
    const params = useParams();
    const { id: bookingId } = params;
    const router = useRouter();

    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    const [token, setToken] = useState('');
    const [uid, setUid] = useState<number | string | null>(null);
    const [channel, setChannel] = useState('');
    const [isJoined, setIsJoined] = useState(false);

    // Agora Hooks
    const { localMicrophoneTrack } = useLocalMicrophoneTrack(micOn);
    const { localCameraTrack } = useLocalCameraTrack(cameraOn);
    const remoteUsers = useRemoteUsers();

    usePublish([localMicrophoneTrack, localCameraTrack]);

    // Join hook will be called once we have token & uid
    useJoin(
        { appid: APP_ID, channel: channel, token: token ? token : null, uid: uid },
        isJoined
    );

    // Fetch Token on Mount
    useEffect(() => {
        if (!bookingId || !auth.currentUser) return;

        async function fetchToken() {
            try {
                const tokenResponse = await auth.currentUser?.getIdToken();
                // API Endpoint
                const res = await fetch(`https://us-central1-talimi-fb960.cloudfunctions.net/api/classes/${bookingId}/join`, {
                    headers: {
                        'Authorization': `Bearer ${tokenResponse}`
                    }
                });

                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || 'Failed to get token');
                }

                const data = await res.json();
                setToken(data.token);
                setChannel(data.channelName);
                setUid(data.uid);
                setIsJoined(true);
            } catch (err) {
                console.error("Error fetching class token:", err);
                alert("Failed to join class. Please try again.");
                router.push('/dashboard');
            }
        }

        fetchToken();
    }, [bookingId, router]);


    // Chat State
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Chat Subscription (Same as before)
    useEffect(() => {
        if (!bookingId) return;
        const q = query(
            collection(db, 'bookings', bookingId as string, 'messages'),
            orderBy('timestamp', 'asc')
        );
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs: Message[] = [];
            snapshot.forEach((doc) => msgs.push({ id: doc.id, ...doc.data() } as Message));
            setMessages(msgs);
            scrollToBottom();
        });
        return () => unsubscribe();
    }, [bookingId]);

    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !auth.currentUser) return;
        try {
            await addDoc(collection(db, 'bookings', bookingId as string, 'messages'), {
                text: newMessage,
                senderName: auth.currentUser.displayName || auth.currentUser.phoneNumber || 'Anonymous',
                senderId: auth.currentUser.uid,
                timestamp: serverTimestamp()
            });
            setNewMessage('');
        } catch (error) { console.error("Error sending message:", error); }
    };

    const toggleMic = () => setMicOn(a => !a);
    const toggleCamera = () => setCameraOn(a => !a);

    const endCall = () => {
        if (confirm("Are you sure you want to leave the class?")) {
            setIsJoined(false);
            router.push('/dashboard');
        }
    };

    return (
        <main className="h-screen bg-slate-900 flex flex-col overflow-hidden">
            {/* Header */}
            <header className="h-16 bg-slate-800/50 backdrop-blur-md border-b border-white/10 flex justify-between items-center px-6 shrink-0">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-white font-bold">
                        T
                    </div>
                    <div>
                        <h1 className="text-white font-bold text-sm md:text-base">Live Class</h1>
                        <p className="text-slate-400 text-xs">Booking ID: {bookingId}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded-full flex items-center gap-2 animate-pulse">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        LIVE
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex relative">
                {/* Main Video Area */}
                <div className="flex-1 bg-black relative flex items-center justify-center flex-wrap gap-4 p-4">

                    {/* Render Local User if Camera is On */}
                    <div className="relative w-full md:w-1/2 aspect-video bg-slate-800 rounded-xl overflow-hidden border border-slate-700">
                        <LocalUser
                            audioTrack={localMicrophoneTrack}
                            cameraOn={cameraOn}
                            micOn={micOn}
                            videoTrack={localCameraTrack}
                            cover="https://www.agora.io/en/wp-content/uploads/2022/10/3d-spatial-audio-icon.svg"
                        >
                            <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">You</span>
                        </LocalUser>
                    </div>

                    {/* Render Remote Users */}
                    {remoteUsers.map(user => (
                        <div key={user.uid} className="relative w-full md:w-1/2 aspect-video bg-slate-800 rounded-xl overflow-hidden border border-slate-700">
                            <RemoteUser user={user} cover="https://www.agora.io/en/wp-content/uploads/2022/10/3d-spatial-audio-icon.svg">
                                <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">User {user.uid}</span>
                            </RemoteUser>
                        </div>
                    ))}

                    {remoteUsers.length === 0 && (
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-slate-500 text-center">
                            <p>Waiting for others to join...</p>
                        </div>
                    )}
                </div>

                {/* Sidebar (Chat) */}
                <div className="hidden lg:flex w-80 bg-slate-800 border-l border-white/10 flex-col">
                    <div className="flex border-b border-white/10">
                        <button className="flex-1 py-3 text-sm font-medium text-white border-b-2 border-primary">Chat</button>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto space-y-4">
                        {messages.length === 0 && <div className="text-center text-slate-500 text-sm mt-10">No messages yet.</div>}
                        {messages.map((msg) => {
                            const isMe = msg.senderId === auth.currentUser?.uid;
                            return (
                                <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${isMe ? 'bg-primary' : 'bg-purple-500'}`}>
                                        {msg.senderName.charAt(0).toUpperCase()}
                                    </div>
                                    <div className={`max-w-[80%]`}>
                                        <div className={`mt-1 p-3 rounded-xl text-sm ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-slate-700 text-slate-200 rounded-tl-none'}`}>
                                            {msg.text}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="p-4 border-t border-white/10">
                        <form onSubmit={sendMessage} className="relative">
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder="Type a message..."
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-4 pr-10 text-white text-sm focus:outline-none focus:border-primary"
                            />
                            <button type="submit" disabled={!newMessage.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary disabled:opacity-50 transition">
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Footer Controls */}
            <footer className="h-20 bg-slate-800 border-t border-white/10 flex justify-center items-center gap-4 shrink-0">
                <button onClick={toggleMic} className={`p-4 rounded-full transition ${micOn ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-red-500 text-white hover:bg-red-600'}`}>
                    {micOn ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
                </button>
                <button onClick={toggleCamera} className={`p-4 rounded-full transition ${cameraOn ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-red-500 text-white hover:bg-red-600'}`}>
                    {cameraOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                </button>
                <button onClick={endCall} className="px-8 py-4 bg-red-600 text-white font-bold rounded-full hover:bg-red-700 transition flex items-center gap-2">
                    <PhoneOff className="w-6 h-6" />
                    <span className="hidden md:inline">End Call</span>
                </button>
            </footer>
        </main>
    );
}
