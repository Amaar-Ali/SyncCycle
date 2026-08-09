import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MessageCircle, Send, User, Clock, Paperclip, ImageIcon, Video, Sticker, FileText, Smile, Mic, Play, Pause, Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ref, push, onValue, onChildAdded, onChildChanged, onChildRemoved, serverTimestamp, query, orderByChild, limitToLast, off } from 'firebase/database';
import { realtimeDb } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { uploadToCloudinary } from '@/config/cloudinary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  timestamp: number;
  isAdmin?: boolean;
  imageUrl?: string;
  videoUrl?: string;
  videoThumbnail?: string;
  voiceUrl?: string;
  voiceDuration?: number;
  stickerUrl?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
}

interface ChatSession {
  userId: string;
  userName: string;
  userPhoto?: string;
  lastMessage?: string;
  lastMessageTime?: number;
}

const AdminChatPanel = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [chatSessions, setChatSessions] = useState<Record<string, ChatSession>>({});
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [customStickers, setCustomStickers] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const stickerInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const messageCacheRef = useRef<Map<string, Message>>(new Map());

  // Load all chat sessions
  useEffect(() => {
    const sessionsRef = ref(realtimeDb, 'chatSessions');
    
    const unsubscribe = onValue(sessionsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const sessions: Record<string, ChatSession> = {};
        Object.keys(data).forEach((userId) => {
          const userSessions = data[userId];
          const lastSession = Object.values(userSessions)[Object.values(userSessions).length - 1] as any;
          sessions[userId] = {
            userId,
            userName: lastSession.userName,
            userPhoto: lastSession.userPhoto,
            lastMessage: lastSession.lastMessage,
            lastMessageTime: lastSession.lastMessageTime,
          };
        });
        setChatSessions(sessions);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load messages for selected chat with incremental processing
  useEffect(() => {
    if (!selectedChat) return;

    messageCacheRef.current.clear();

    const messagesRef = ref(realtimeDb, `chats/${selectedChat}/messages`);
    const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(50));
    const cache = messageCacheRef.current;

    const updateMessages = () => {
      setMessages(Array.from(cache.values()).sort((a, b) => a.timestamp - b.timestamp));
      scrollToBottom();
    };

    const handleChildAdded = onChildAdded(messagesQuery, (snapshot) => {
      const key = snapshot.key;
      const value = snapshot.val();
      if (!key || !value) return;

      cache.set(key, {
        id: key,
        text: value.text || '',
        senderId: value.senderId,
        senderName: value.senderName,
        senderPhoto: value.senderPhoto,
        timestamp: value.timestamp || 0,
        isAdmin: value.isAdmin || false,
        imageUrl: value.imageUrl,
        videoUrl: value.videoUrl,
        videoThumbnail: value.videoThumbnail,
        voiceUrl: value.voiceUrl,
        voiceDuration: value.voiceDuration,
        stickerUrl: value.stickerUrl,
        fileUrl: value.fileUrl,
        fileName: value.fileName,
        fileSize: value.fileSize,
        fileType: value.fileType,
      });

      updateMessages();
    });

    const handleChildChanged = onChildChanged(messagesQuery, (snapshot) => {
      const key = snapshot.key;
      const value = snapshot.val();
      if (!key || !value) return;

      cache.set(key, {
        id: key,
        text: value.text || '',
        senderId: value.senderId,
        senderName: value.senderName,
        senderPhoto: value.senderPhoto,
        timestamp: value.timestamp || 0,
        isAdmin: value.isAdmin || false,
        imageUrl: value.imageUrl,
        videoUrl: value.videoUrl,
        videoThumbnail: value.videoThumbnail,
        voiceUrl: value.voiceUrl,
        voiceDuration: value.voiceDuration,
        stickerUrl: value.stickerUrl,
        fileUrl: value.fileUrl,
        fileName: value.fileName,
        fileSize: value.fileSize,
        fileType: value.fileType,
      });

      updateMessages();
    });

    const handleChildRemoved = onChildRemoved(messagesQuery, (snapshot) => {
      const key = snapshot.key;
      if (!key) return;

      cache.delete(key);
      updateMessages();
    });

    return () => {
      off(messagesQuery);
      cache.clear();
    };
  }, [selectedChat]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load custom stickers
  useEffect(() => {
    if (!currentUser) return;
    const savedStickers = localStorage.getItem(`adminStickers_${currentUser.uid}`);
    if (savedStickers) {
      setCustomStickers(JSON.parse(savedStickers));
    }
  }, [currentUser]);

  // Close attachment menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(event.target as Node)) {
        setShowAttachMenu(false);
      }
    };
    if (showAttachMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAttachMenu]);

  // File handling functions
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      setSelectedImage(file);
    } else {
      setSelectedImage(file);
      setImagePreview(null);
    }
  };

  const uploadFile = async (file: File) => {
    const cloudinaryUrl = await uploadToCloudinary(file);
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const isAudio = file.type.startsWith('audio/');
    
    return { 
      url: cloudinaryUrl, 
      name: file.name, 
      size: file.size, 
      type: file.type, 
      isImage, 
      isVideo,
      isAudio
    };
  };

  // Voice recording — uses Date.now() for accurate elapsed time
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingStartTimeRef.current = Date.now();
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(Math.floor((Date.now() - recordingStartTimeRef.current) / 1000));
      }, 200);
    } catch (error) {
      toast({ title: "❌ Error", description: "Could not access microphone. Please allow microphone access.", variant: "destructive" });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = () => { mediaRecorderRef.current = null; };
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setAudioBlob(null);
    setRecordingTime(0);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const sendVoiceMessage = async () => {
    if (!audioBlob || !currentUser || !selectedChat) return;
    setUploading(true);
    try {
      const voiceFile = new File([audioBlob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const cloudinaryUrl = await uploadToCloudinary(voiceFile);

      await push(ref(realtimeDb, `chats/${selectedChat}/messages`), {
        text: '',
        senderId: currentUser.uid,
        senderName: 'Support Team',
        senderPhoto: currentUser.photoURL || '',
        timestamp: serverTimestamp(),
        isAdmin: true,
        voiceUrl: cloudinaryUrl,
        voiceDuration: recordingTime,
      });
      setAudioBlob(null);
      setRecordingTime(0);
      toast({ title: "✨ Voice message sent!", duration: 2000 });
    } catch (error) {
      toast({ title: "❌ Error", description: "Failed to send voice message", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  // Sticker functions
  const handleStickerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: "❌ Error", description: "Please upload an image file", variant: "destructive" });
      return;
    }
    try {
      const cloudinaryUrl = await uploadToCloudinary(file);
      const newStickers = [...customStickers, cloudinaryUrl];
      setCustomStickers(newStickers);
      localStorage.setItem(`adminStickers_${currentUser.uid}`, JSON.stringify(newStickers));
      toast({ title: "✨ Sticker added!", duration: 2000 });
    } catch (error) {
      console.error('Error uploading sticker:', error);
      toast({ title: "❌ Error", description: "Failed to upload sticker", variant: "destructive" });
    }
  };

  const sendSticker = async (stickerUrl: string) => {
    if (!currentUser || !selectedChat) return;
    setUploading(true);
    try {
      await push(ref(realtimeDb, `chats/${selectedChat}/messages`), {
        text: '',
        senderId: currentUser.uid,
        senderName: 'Support Team',
        senderPhoto: currentUser.photoURL || '',
        timestamp: serverTimestamp(),
        isAdmin: true,
        stickerUrl: stickerUrl,
      });
      setShowStickerPicker(false);
      toast({ title: "✨ Sticker sent!", duration: 2000 });
    } catch (error) {
      toast({ title: "❌ Error", description: "Failed to send sticker", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const downloadMedia = (url: string, filename: string) => {
    try {
      adminDownloadUrl(url, filename);
      toast({ title: "✅ Downloaded!", duration: 2000 });
    } catch (error) {
      toast({ title: "❌ Error", description: "Failed to download media", variant: "destructive" });
    }
  };

  const sendMessage = async () => {
    if ((!newMessage.trim() && !selectedImage) || !currentUser || !selectedChat) return;

    setUploading(true);
    const messagesRef = ref(realtimeDb, `chats/${selectedChat}/messages`);

    try {
      let fileData = selectedImage ? await uploadFile(selectedImage) : null;

      const messageData: any = {
        text: newMessage.trim(),
        senderId: currentUser.uid,
        senderName: 'Support Team',
        senderPhoto: currentUser.photoURL || '',
        timestamp: serverTimestamp(),
        isAdmin: true,
      };

      if (fileData) {
        if (fileData.isImage) {
          messageData.imageUrl = fileData.url;
        } else if (fileData.isVideo) {
          messageData.videoUrl = fileData.url;
          messageData.fileName = fileData.name;
        } else if (fileData.isAudio) {
          messageData.voiceUrl = fileData.url;
          messageData.voiceDuration = 0;
        } else {
          messageData.fileUrl = fileData.url;
          messageData.fileName = fileData.name;
          messageData.fileSize = fileData.size;
          messageData.fileType = fileData.type;
        }
      }

      await push(messagesRef, messageData);

      setNewMessage('');
      setSelectedImage(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast({ title: "✨ Message sent!", duration: 2000 });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({ title: "❌ Error", description: "Failed to send message", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Live Chat Support
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[600px]">
            {/* Chat Sessions List */}
            <div className="md:col-span-1 border-r border-border overflow-y-auto">
              <h3 className="text-sm font-semibold text-foreground mb-3 px-2">Active Conversations</h3>
              {Object.keys(chatSessions).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm">No active chats</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {Object.entries(chatSessions).map(([userId, session]) => (
                    <motion.button
                      key={userId}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedChat(userId)}
                      className={`w-full p-3 rounded-lg text-left transition-colors ${
                        selectedChat === userId
                          ? 'bg-pink-50 border-2 border-pink-200'
                          : 'bg-surface hover:bg-muted border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {session.userPhoto ? (
                          <img
                            src={session.userPhoto}
                            alt={session.userName}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-surface-strong flex items-center justify-center">
                            <User className="w-5 h-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {session.userName}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {session.lastMessage || 'No messages yet'}
                          </p>
                          {session.lastMessageTime && (
                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(session.lastMessageTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            {/* Chat Messages */}
            <div className="md:col-span-2 flex flex-col">
              {!selectedChat ? (
                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <MessageCircle className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Select a conversation to start chatting</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Messages Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface rounded-lg">
                    {messages.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p className="text-sm">No messages yet</p>
                      </div>
                    ) : (
                      messages.map((message) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${message.isAdmin ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`flex gap-2 max-w-[80%] ${message.isAdmin ? 'flex-row-reverse' : 'flex-row'}`}>
                            {message.senderPhoto ? (
                              <img
                                src={message.senderPhoto}
                                alt={message.senderName}
                                className="w-8 h-8 rounded-full flex-shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-surface-strong flex items-center justify-center flex-shrink-0">
                                <User className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <div
                                className={`rounded-2xl px-4 py-2 ${
                                  message.isAdmin
                                    ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                                    : 'bg-card border border-border'
                                }`}
                              >
                                {/* Sticker */}
                                {message.stickerUrl && (
                                  <img src={message.stickerUrl} alt="Sticker" className="w-32 h-32 object-contain cursor-pointer" onClick={() => setImagePreviewUrl(message.stickerUrl!)} />
                                )}

                                {/* Image */}
                                {message.imageUrl && !message.stickerUrl && (
                                  <img src={message.imageUrl} alt="" className="rounded mb-1 max-w-[200px] cursor-pointer hover:opacity-90" onClick={() => setImagePreviewUrl(message.imageUrl!)} />
                                )}

                                {/* Video */}
                                {message.videoUrl && (
                                  <div className="relative rounded-lg mb-1 max-w-[220px] cursor-pointer group overflow-hidden" onClick={() => setVideoPreviewUrl(message.videoUrl!)}>
                                    {message.videoThumbnail ? (
                                      <img src={message.videoThumbnail} alt="Video" className="rounded-lg w-full" />
                                    ) : (
                                      <div className="w-full h-36 bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg flex flex-col items-center justify-center gap-2">
                                        <Video className="w-8 h-8 text-muted-foreground" />
                                        <span className="text-[10px] text-muted-foreground font-medium">Video</span>
                                      </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/25 rounded-lg flex items-center justify-center group-hover:bg-black/35 transition-colors">
                                      <motion.div
                                        whileHover={{ scale: 1.1 }}
                                        whileTap={{ scale: 0.9 }}
                                        className="w-11 h-11 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg"
                                      >
                                        <Play className="w-5 h-5 text-foreground ml-0.5" />
                                      </motion.div>
                                    </div>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); downloadMedia(message.videoUrl!, message.fileName || 'video.mp4'); }}
                                      className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all active:scale-90"
                                    >
                                      <Download className="w-3.5 h-3.5 text-white" />
                                    </button>
                                  </div>
                                )}

                                {/* Voice Message */}
                                {message.voiceUrl && <VoicePlayer voiceUrl={message.voiceUrl} duration={message.voiceDuration || 0} isAdmin={message.isAdmin} />}

                                {/* File */}
                                {message.fileUrl && !message.videoUrl && (
                                  <div
                                    onClick={() => downloadMedia(message.fileUrl!, message.fileName || 'file')}
                                    className={`flex items-center gap-1.5 p-2 rounded-lg mb-1 text-[11px] cursor-pointer transition-colors ${
                                      message.isAdmin ? 'bg-white/20 hover:bg-white/30' : 'bg-muted hover:bg-muted'
                                    }`}
                                  >
                                    <FileText className="w-4 h-4 flex-shrink-0" />
                                    <span className="truncate flex-1 font-medium">{message.fileName}</span>
                                    <Download className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />
                                  </div>
                                )}

                                {message.text && <p className="text-sm">{message.text}</p>}
                              </div>
                              <p className={`text-[10px] text-muted-foreground mt-1 ${message.isAdmin ? 'text-right' : 'text-left'}`}>
                                {new Date(message.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input Area */}
                  <div className="p-4 bg-card border-t border-border">
                    {/* Voice recording indicator */}
                    <AnimatePresence>
                      {isRecording && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mb-2 overflow-hidden"
                        >
                          <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-2xl border border-red-100">
                            <motion.div
                              animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                              transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                              className="w-3 h-3 bg-red-500 rounded-full flex-shrink-0"
                            />
                            <div className="flex items-center gap-[3px] flex-1">
                              {Array.from({ length: 24 }).map((_, i) => (
                                <motion.div
                                  key={i}
                                  animate={{ height: [4, Math.random() * 20 + 6, 4] }}
                                  transition={{ duration: 0.5 + Math.random() * 0.5, repeat: Infinity, repeatType: "reverse", delay: i * 0.05 }}
                                  className="w-[3px] bg-red-400 rounded-full"
                                  style={{ minHeight: 4 }}
                                />
                              ))}
                            </div>
                            <span className="text-sm font-mono font-semibold text-red-600 flex-shrink-0 min-w-[40px] text-right tabular-nums">
                              {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                            </span>
                            <button onClick={cancelRecording} className="p-1.5 hover:bg-red-100 rounded-full transition-colors flex-shrink-0">
                              <X className="w-4 h-4 text-red-500" />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Audio preview — after recording, before sending */}
                    <AnimatePresence>
                      {audioBlob && !isRecording && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mb-2 overflow-hidden"
                        >
                          <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border border-purple-100">
                            <div className="w-9 h-9 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                              <Mic className="w-4 h-4 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground">Voice message</p>
                              <p className="text-xs text-muted-foreground">
                                {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')} duration
                              </p>
                            </div>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={sendVoiceMessage}
                              disabled={uploading}
                              className="px-4 py-1.5 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-semibold rounded-full shadow-md disabled:opacity-50 transition-all"
                            >
                              {uploading ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              ) : (
                                'Send'
                              )}
                            </motion.button>
                            <button onClick={() => { setAudioBlob(null); setRecordingTime(0); }} className="p-1.5 hover:bg-purple-100 rounded-full transition-colors flex-shrink-0">
                              <X className="w-4 h-4 text-purple-500" />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Preview */}
                    {(imagePreview || selectedImage) && (
                      <div className="mb-2 flex items-center gap-2 p-2 bg-muted rounded-lg">
                        {imagePreview ? (
                          <img src={imagePreview} alt="" className="h-12 w-12 object-cover rounded" />
                        ) : (
                          <>
                            <FileText className="w-6 h-6 text-muted-foreground" />
                            <span className="text-sm text-foreground truncate flex-1">{selectedImage?.name}</span>
                          </>
                        )}
                        <button
                          onClick={() => {
                            setSelectedImage(null);
                            setImagePreview(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="p-1 hover:bg-muted rounded-full"
                        >
                          <X className="w-4 h-4 text-muted-foreground" />
                        </button>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,.pdf,.doc,.docx,.txt,.zip,.xlsx,.ppt,.pptx" className="hidden" />
                      <input type="file" ref={videoInputRef} onChange={handleFileSelect} accept="video/*" className="hidden" />
                      <input type="file" ref={stickerInputRef} onChange={handleStickerUpload} accept="image/*" className="hidden" />
                      
                      {/* Unified Attachment Button */}
                      <div className="relative" ref={attachMenuRef}>
                        <motion.button
                          onClick={() => setShowAttachMenu(!showAttachMenu)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className={`w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full transition-all ${
                            showAttachMenu 
                              ? 'bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-lg' 
                              : 'text-muted-foreground hover:text-pink-500 hover:bg-pink-50'
                          }`}
                        >
                          <Paperclip className="w-5 h-5" />
                        </motion.button>

                        {/* Attachment Menu — centered above button */}
                        <AnimatePresence>
                          {showAttachMenu && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.85, y: 6 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.85, y: 6 }}
                              transition={{ type: "spring", stiffness: 500, damping: 30 }}
                              style={{ transformOrigin: 'bottom left' }}
                              className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1.5"
                            >
                              {[
                                { icon: <ImageIcon className="w-5 h-5 text-pink-600" />, bg: 'bg-pink-100 hover:bg-pink-200', title: 'Photo', action: () => fileInputRef.current?.click() },
                                { icon: <Video className="w-5 h-5 text-purple-600" />, bg: 'bg-purple-100 hover:bg-purple-200', title: 'Video', action: () => videoInputRef.current?.click() },
                                { icon: <Sticker className="w-5 h-5 text-yellow-600" />, bg: 'bg-yellow-100 hover:bg-yellow-200', title: 'Sticker', action: () => setShowStickerPicker(true) },
                                { icon: <FileText className="w-5 h-5 text-blue-600" />, bg: 'bg-blue-100 hover:bg-blue-200', title: 'File', action: () => {
                                  const input = document.createElement('input');
                                  input.type = 'file';
                                  input.accept = '.pdf,.doc,.docx,.txt,.zip,.xlsx,.ppt,.pptx';
                                  input.onchange = (e: any) => handleFileSelect(e);
                                  input.click();
                                }},
                              ].map(({ icon, bg, title, action }) => (
                                <motion.button
                                  key={title}
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => { action(); setShowAttachMenu(false); }}
                                  className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center transition-colors`}
                                  title={title}
                                >
                                  {icon}
                                </motion.button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="w-10 h-10 flex-shrink-0 flex items-center justify-center text-muted-foreground hover:text-orange-500 hover:bg-orange-50 rounded-full transition-all"
                      >
                        <Smile className="w-5 h-5" />
                      </button>

                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-2 border border-border rounded-full focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent text-sm"
                      />
                      
                      {newMessage.trim() || selectedImage ? (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={sendMessage}
                          disabled={uploading}
                          className="w-10 h-10 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center text-white disabled:opacity-50"
                        >
                          {uploading ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </motion.button>
                      ) : (
                        <motion.button
                          onClick={toggleRecording}
                          whileTap={{ scale: 0.9 }}
                          className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center text-white transition-all ${
                            isRecording 
                              ? 'bg-red-500 shadow-lg shadow-red-200' 
                              : 'bg-gradient-to-r from-pink-500 to-purple-500'
                          }`}
                        >
                          {isRecording ? (
                            <motion.div
                              animate={{ scale: [1, 1.15, 1] }}
                              transition={{ duration: 1, repeat: Infinity }}
                            >
                              <div className="w-4 h-4 bg-card rounded-sm" />
                            </motion.div>
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </motion.button>
                      )}
                    </div>

                    {/* Emoji Picker */}
                    <AnimatePresence>
                      {showEmojiPicker && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-20 left-4 right-4 bg-card rounded-2xl shadow-2xl border p-4 z-50"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-sm">Quick Emojis</h3>
                            <button onClick={() => setShowEmojiPicker(false)} className="p-1 hover:bg-muted rounded-full">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-8 gap-2">
                            {['😊', '😂', '❤️', '🔥', '👍', '🎉', '😍', '🥰', '😢', '😮', '🤔', '👏', '🙏', '💪', '✨', '🌟'].map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => { setNewMessage(prev => prev + emoji); setShowEmojiPicker(false); }}
                                className="text-2xl hover:bg-muted rounded-lg p-2 transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Sticker Picker */}
                    <AnimatePresence>
                      {showStickerPicker && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-20 left-4 right-4 bg-card rounded-2xl shadow-2xl border p-4 max-h-64 overflow-y-auto z-50"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-sm">Stickers</h3>
                            <div className="flex gap-2">
                              <button
                                onClick={() => stickerInputRef.current?.click()}
                                className="px-3 py-1 bg-pink-500 text-white text-xs rounded-full hover:bg-pink-600"
                              >
                                + Add Custom
                              </button>
                              <button onClick={() => setShowStickerPicker(false)} className="p-1 hover:bg-muted rounded-full">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {customStickers.length === 0 ? (
                              <div className="col-span-4 text-center py-8 text-muted-foreground text-sm">
                                No custom stickers yet. Add your first one!
                              </div>
                            ) : (
                              customStickers.map((sticker, index) => (
                                <motion.button
                                  key={index}
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => sendSticker(sticker)}
                                  className="aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-pink-500"
                                >
                                  <img src={sticker} alt="Sticker" className="w-full h-full object-cover" />
                                </motion.button>
                              ))
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Image Preview Modal */}
      <AnimatePresence>
        {imagePreviewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setImagePreviewUrl(null)}
            className="fixed inset-0 z-[10001] bg-black/90 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative max-w-4xl max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={imagePreviewUrl} alt="Preview" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl" />
              <button onClick={() => setImagePreviewUrl(null)} className="absolute top-4 right-4 w-10 h-10 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white">
                <X className="w-6 h-6" />
              </button>
              <div className="absolute bottom-4 right-4 flex gap-2">
                <button onClick={() => downloadMedia(imagePreviewUrl, 'image.jpg')} className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center gap-2 text-white text-sm font-medium">
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Preview Modal */}
      <AnimatePresence>
        {videoPreviewUrl && (
          <AdminVideoPreviewModal
            videoUrl={videoPreviewUrl}
            onClose={() => setVideoPreviewUrl(null)}
            onDownload={(url) => downloadMedia(url, 'video.mp4')}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper: convert base64 data URL to object URL (chunked for large files)
const adminBase64ToObjectUrl = (base64: string): string => {
  try {
    const [header, data] = base64.split(',');
    const mime = header.match(/:(.*?);/)?.[1] || 'application/octet-stream';
    const binary = atob(data);
    const len = binary.length;
    const CHUNK = 65536;
    const chunks: Uint8Array[] = [];
    for (let offset = 0; offset < len; offset += CHUNK) {
      const end = Math.min(offset + CHUNK, len);
      const chunk = new Uint8Array(end - offset);
      for (let i = 0; i < chunk.length; i++) chunk[i] = binary.charCodeAt(offset + i);
      chunks.push(chunk);
    }
    return URL.createObjectURL(new Blob(chunks, { type: mime }));
  } catch {
    return base64;
  }
};

// Helper: download base64 or regular URL
const adminDownloadUrl = (url: string, filename: string) => {
  if (url.startsWith('data:')) {
    const objUrl = adminBase64ToObjectUrl(url);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};

// Admin Video Preview Modal — robust with loading state and error handling
const AdminVideoPreviewModal = ({ videoUrl, onClose, onDownload }: { videoUrl: string; onClose: () => void; onDownload: (url: string) => void }) => {
  const [objectUrl, setObjectUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let url: string | undefined;
    setIsLoading(true);
    setError(false);

    if (videoUrl.startsWith('data:')) {
      try {
        url = adminBase64ToObjectUrl(videoUrl);
        setObjectUrl(url);
      } catch {
        setError(true);
        setIsLoading(false);
      }
    } else {
      setObjectUrl(videoUrl);
    }

    return () => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [videoUrl]);

  const handleVideoReady = () => setIsLoading(false);
  const handleVideoError = () => { setIsLoading(false); setError(true); };

  if (!objectUrl && !error) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[10001] bg-black/95 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="relative max-w-3xl max-h-[90vh] w-full flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {isLoading && !error && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-center gap-4 text-white">
            <Video className="w-16 h-16 opacity-50" />
            <p className="text-lg font-medium">Unable to play video</p>
            <p className="text-sm text-white/60">The video format may not be supported</p>
            <button
              onClick={() => onDownload(videoUrl)}
              className="mt-2 px-6 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center gap-2 text-white transition-colors text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Download instead
            </button>
          </div>
        ) : (
          <>
            <video
              src={objectUrl}
              controls
              autoPlay
              playsInline
              onCanPlay={handleVideoReady}
              onError={handleVideoError}
              className={`max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl w-full transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
            />
            {!isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex items-center gap-3"
              >
                <button
                  onClick={() => onDownload(videoUrl)}
                  className="px-5 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-full flex items-center gap-2 text-white transition-all text-sm font-medium active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  Save video
                </button>
              </motion.div>
            )}
          </>
        )}

        <button
          onClick={onClose}
          className="absolute -top-2 -right-2 w-10 h-10 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-colors active:scale-90"
        >
          <X className="w-5 h-5" />
        </button>
      </motion.div>
    </motion.div>
  );
};

// Generate consistent waveform bars from a seed
const adminGenerateWaveform = (seed: string, barCount: number = 28): number[] => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  const bars: number[] = [];
  for (let i = 0; i < barCount; i++) {
    hash = ((hash << 5) - hash) + i;
    hash |= 0;
    const base = (Math.abs(Math.sin(i * 0.5 + (hash % 100) * 0.01)) * 0.6 + 0.2);
    const variance = (Math.abs((hash >> (i % 16)) % 100) / 100) * 0.3;
    bars.push(Math.min(1, base + variance));
  }
  return bars;
};

// Voice Player Component — waveform style, no download button
const VoicePlayer = ({ voiceUrl, duration: propDuration, isAdmin }: any) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [realDuration, setRealDuration] = useState<number>(propDuration || 0);
  const [objectUrl, setObjectUrl] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);
  const waveform = useMemo(() => adminGenerateWaveform(voiceUrl?.slice(-40) || '', 28), [voiceUrl]);

  useEffect(() => {
    if (!voiceUrl) return;
    let url: string | undefined;
    if (voiceUrl.startsWith('data:')) {
      url = adminBase64ToObjectUrl(voiceUrl);
      setObjectUrl(url);
    } else {
      setObjectUrl(voiceUrl);
    }
    return () => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [voiceUrl]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      const d = audioRef.current.duration;
      if (isFinite(d) && d > 0) setRealDuration(d);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!audioRef.current || !waveformRef.current || realDuration === 0) return;
    const rect = waveformRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioRef.current.currentTime = ratio * realDuration;
    if (!isPlaying) {
      audioRef.current.play().catch(console.error);
      setIsPlaying(true);
    }
  };

  const formatDuration = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = realDuration > 0 ? currentTime / realDuration : 0;

  return (
    <div className={`flex items-center gap-2.5 p-2.5 rounded-xl min-w-[220px] ${
      isAdmin ? 'bg-white/10' : 'bg-surface'
    }`}
    onClick={(e) => e.stopPropagation()}>
      <audio
        ref={audioRef}
        src={objectUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onLoadedMetadata={handleLoadedMetadata}
        preload="metadata"
      />
      <button
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
          isAdmin
            ? 'bg-white/25 hover:bg-white/35'
            : 'bg-gradient-to-br from-pink-500 to-purple-600 shadow-md shadow-pink-200'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 text-white" />
        ) : (
          <Play className="w-4 h-4 text-white ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <div
          ref={waveformRef}
          className="flex items-end gap-[2px] h-[28px] cursor-pointer"
          onClick={handleWaveformClick}
        >
          {waveform.map((height, i) => {
            const barProgress = i / waveform.length;
            const isActive = barProgress <= progress;
            return (
              <div
                key={i}
                className={`flex-1 rounded-full transition-colors duration-75 ${
                  isActive
                    ? isAdmin ? 'bg-card' : 'bg-pink-500'
                    : isAdmin ? 'bg-white/25' : 'bg-surface-strong'
                }`}
                style={{ height: `${height * 100}%`, minHeight: 3 }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className={`text-[10px] font-mono tabular-nums ${isAdmin ? 'text-white/60' : 'text-muted-foreground'}`}>
            {isPlaying || currentTime > 0 ? formatDuration(currentTime) : formatDuration(realDuration)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default AdminChatPanel;









