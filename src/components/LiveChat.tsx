import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { MessageCircle, X, Send, Minimize2, User, Trash2, Check, CheckCheck, Image as ImageIcon, Edit2, Search, Smile, FileText, Download, Paperclip, ChevronUp, ChevronDown, Copy, ArrowDown, Mic, Play, Pause, Video, Sticker, Plus } from 'lucide-react';
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { ref, push, onValue, onChildAdded, onChildChanged, onChildRemoved, query, orderByChild, limitToLast, endAt, get, remove, update, set, off, onDisconnect, serverTimestamp } from 'firebase/database';
import { realtimeDb } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { uploadToCloudinary } from '@/config/cloudinary';

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  timestamp: number;
  isAdmin?: boolean;
  isSystem?: boolean;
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
  read?: boolean;
  edited?: boolean;
  editedAt?: number;
  replyTo?: {
    id: string;
    text: string;
    senderName: string;
  };
  reactions?: {
    [emoji: string]: string[];
  };
}

const LiveChat = () => {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [activeMessage, setActiveMessage] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [adminIsTyping, setAdminIsTyping] = useState(false);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(0);
  const [showNewMessageIndicator, setShowNewMessageIndicator] = useState(false);
  const [lastReadMessageId, setLastReadMessageId] = useState<string | null>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [customStickers, setCustomStickers] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [adminPresence, setAdminPresence] = useState<{ online: boolean; lastSeen: number | null } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const stickerInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number>(0); // timestamp when recording started
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messageRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const chatId = 'global-chat';

  const messageCacheRef = useRef<Map<string, Message>>(new Map());
  const isOpenRef = useRef(isOpen);
  const isNearBottomRef = useRef(isNearBottom);
  const lastReadMessageIdRef = useRef(lastReadMessageId);

  useEffect(() => { isOpenRef.current = isOpen; }, [isOpen]);
  useEffect(() => { isNearBottomRef.current = isNearBottom; }, [isNearBottom]);
  useEffect(() => { lastReadMessageIdRef.current = lastReadMessageId; }, [lastReadMessageId]);

  // Lazy loading state
  const [loadedMessageCount, setLoadedMessageCount] = useState(50);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [isLoadingOlderFromServer, setIsLoadingOlderFromServer] = useState(false);
  const oldestTimestampRef = useRef<number | null>(null);

  const visibleMessages = useMemo(() => {
    const totalMessages = messages.length;
    const startIndex = Math.max(0, totalMessages - loadedMessageCount);
    return messages.slice(startIndex);
  }, [messages, loadedMessageCount]);

  useEffect(() => {
    if (!user || !isOpen) return;

    const messagesRef = ref(realtimeDb, `chats/${chatId}/messages`);
    const messagesQuery = query(messagesRef, orderByChild('timestamp'), limitToLast(250));
    const cache = messageCacheRef.current;

    const updateMessages = () => {
      const messagesList = Array.from(cache.values()).sort((a, b) => a.timestamp - b.timestamp);
      if (messagesList.length > 0 && oldestTimestampRef.current === null) {
        oldestTimestampRef.current = messagesList[0].timestamp;
      }
      setMessages(prev => {
        if (!isNearBottomRef.current && messagesList.length > prev.length) {
          const newMsg = messagesList[messagesList.length - 1];
          if (newMsg.isAdmin && lastReadMessageIdRef.current !== newMsg.id) {
            setShowNewMessageIndicator(true);
          }
        }

        if (!isOpenRef.current) {
          const unread = messagesList.filter(
            (msg) => msg.isAdmin && msg.timestamp > (Date.now() - 60000)
          ).length;
          setUnreadCount(unread);
        }

        return messagesList;
      });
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
        isSystem: value.isSystem || false,
        imageUrl: value.imageUrl,
        fileUrl: value.fileUrl,
        fileName: value.fileName,
        fileSize: value.fileSize,
        fileType: value.fileType,
        videoUrl: value.videoUrl,
        videoThumbnail: value.videoThumbnail,
        voiceUrl: value.voiceUrl,
        voiceDuration: value.voiceDuration,
        stickerUrl: value.stickerUrl,
        read: value.read || false,
        edited: value.edited || false,
        editedAt: value.editedAt,
        reactions: value.reactions || {},
        ...(value.replyTo && {
          replyTo: {
            id: value.replyTo.id,
            text: value.replyTo.text,
            senderName: value.replyTo.senderName,
          }
        })
      });

      updateMessages();
      if (isNearBottomRef.current) scrollToBottom();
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
        isSystem: value.isSystem || false,
        imageUrl: value.imageUrl,
        fileUrl: value.fileUrl,
        fileName: value.fileName,
        fileSize: value.fileSize,
        fileType: value.fileType,
        videoUrl: value.videoUrl,
        videoThumbnail: value.videoThumbnail,
        voiceUrl: value.voiceUrl,
        voiceDuration: value.voiceDuration,
        stickerUrl: value.stickerUrl,
        read: value.read || false,
        edited: value.edited || false,
        editedAt: value.editedAt,
        reactions: value.reactions || {},
        ...(value.replyTo && {
          replyTo: {
            id: value.replyTo.id,
            text: value.replyTo.text,
            senderName: value.replyTo.senderName,
          }
        })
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
      oldestTimestampRef.current = null;
      setHasMoreMessages(true);
      setLoadedMessageCount(50);
    };
  }, [user, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      if (isNearBottom) {
        scrollToBottom();
        markMessagesAsRead();
      }
    }
  }, [isOpen, messages, isNearBottom]);

  useEffect(() => {
    if (!user || !isOpen) {
      setAdminIsTyping(false);
      return;
    }
    const typingRef = ref(realtimeDb, `chats/${chatId}/typing/admin`);
    const unsubscribe = onValue(typingRef, (snapshot) => {
      setAdminIsTyping(snapshot.val() === true);
    });
    return () => unsubscribe();
  }, [user, chatId, isOpen]);

  // Presence: write own, read admin's
  useEffect(() => {
    if (!user) return;
    const userPresenceRef = ref(realtimeDb, `chats/${chatId}/presence/${user.uid}`);
    const connectedRef = ref(realtimeDb, '.info/connected');

    // Use .info/connected so onDisconnect is re-registered after every reconnect
    const unsubConn = onValue(connectedRef, (snap) => {
      if (!snap.val()) return;
      onDisconnect(userPresenceRef).update({ online: false, lastSeen: serverTimestamp() });
      set(userPresenceRef, { online: true, lastSeen: Date.now() }).catch(() => {});
    });

    // Read admin's presence in real-time
    const adminPresenceRef = ref(realtimeDb, `chats/${chatId}/presence/admin`);
    const unsubAdmin = onValue(adminPresenceRef, (snap) => {
      if (snap.exists()) {
        const val = snap.val();
        setAdminPresence({ online: val.online === true, lastSeen: typeof val.lastSeen === 'number' ? val.lastSeen : null });
      } else {
        setAdminPresence(null);
      }
    });

    return () => {
      unsubConn();
      unsubAdmin();
      set(userPresenceRef, { online: false, lastSeen: Date.now() }).catch(() => {});
    };
  }, [user]);

  const loadOlderMessages = useCallback(async () => {
    if (!user || !hasMoreMessages || isLoadingOlderFromServer || oldestTimestampRef.current === null) return;
    setIsLoadingOlderFromServer(true);
    try {
      const messagesRef = ref(realtimeDb, `chats/${chatId}/messages`);
      const olderQuery = query(
        messagesRef,
        orderByChild('timestamp'),
        endAt(oldestTimestampRef.current - 1),
        limitToLast(30)
      );
      const snapshot = await get(olderQuery);
      if (!snapshot.exists()) {
        setHasMoreMessages(false);
        return;
      }
      let count = 0;
      snapshot.forEach((child) => {
        const key = child.key!;
        const value = child.val();
        if (!messageCacheRef.current.has(key)) {
          messageCacheRef.current.set(key, {
            id: key,
            text: value.text || '',
            senderId: value.senderId,
            senderName: value.senderName,
            senderPhoto: value.senderPhoto,
            timestamp: value.timestamp || 0,
            isAdmin: value.isAdmin || false,
            isSystem: value.isSystem || false,
            imageUrl: value.imageUrl,
            fileUrl: value.fileUrl,
            fileName: value.fileName,
            fileSize: value.fileSize,
            fileType: value.fileType,
            videoUrl: value.videoUrl,
            videoThumbnail: value.videoThumbnail,
            voiceUrl: value.voiceUrl,
            voiceDuration: value.voiceDuration,
            stickerUrl: value.stickerUrl,
            read: value.read || false,
            edited: value.edited || false,
            editedAt: value.editedAt,
            reactions: value.reactions || {},
            ...(value.replyTo && {
              replyTo: { id: value.replyTo.id, text: value.replyTo.text, senderName: value.replyTo.senderName }
            })
          });
          count++;
        }
      });
      if (count < 30) setHasMoreMessages(false);
      const all = Array.from(messageCacheRef.current.values()).sort((a, b) => a.timestamp - b.timestamp);
      if (all.length > 0) oldestTimestampRef.current = all[0].timestamp;
      setMessages(all);
      setLoadedMessageCount(prev => prev + count);
    } catch (err) {
      console.error('Error loading older messages:', err);
    } finally {
      setIsLoadingOlderFromServer(false);
    }
  }, [user, hasMoreMessages, isLoadingOlderFromServer, chatId]);

  // Detect scroll position and load more messages
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      const distanceFromTop = scrollTop;
      
      setIsNearBottom(distanceFromBottom < 100);

      // Load more messages when scrolling near top
      if (distanceFromTop < 200 && !isLoadingMore && !isLoadingOlderFromServer) {
        if (loadedMessageCount < messages.length) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setLoadedMessageCount(prev => Math.min(prev + 30, messages.length));
            setIsLoadingMore(false);
          }, 300);
        } else if (hasMoreMessages) {
          loadOlderMessages();
        }
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [isLoadingMore, isLoadingOlderFromServer, loadedMessageCount, messages.length, hasMoreMessages, loadOlderMessages]);

  const lastTypingWriteRef = useRef<number>(0);
  const handleTyping = useCallback(() => {
    if (!user) return;
    const now = Date.now();
    if (now - lastTypingWriteRef.current < 5000) return;
    lastTypingWriteRef.current = now;
    const typingRef = ref(realtimeDb, `chats/${chatId}/typing/user`);
    set(typingRef, true).catch(() => {});
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => set(typingRef, false).catch(() => {}), 5000);
  }, [user, chatId]);

  const markMessagesAsRead = async () => {
    if (!user || !isOpen) return;
    const unreadAdminMessages = visibleMessages.filter(msg => msg.isAdmin && !msg.read);
    if (unreadAdminMessages.length === 0) {
      if (visibleMessages.length > 0) setLastReadMessageId(visibleMessages[visibleMessages.length - 1].id);
      return;
    }
    const updates: Record<string, boolean> = {};
    for (const msg of unreadAdminMessages) {
      updates[`chats/${chatId}/messages/${msg.id}/read`] = true;
    }
    await update(ref(realtimeDb), updates);
    if (visibleMessages.length > 0) {
      setLastReadMessageId(visibleMessages[visibleMessages.length - 1].id);
    }
  };

  const formatLastSeen = (ts: number | null): string => {
    if (!ts) return 'last seen recently';
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 60) return 'last seen just now';
    if (diff < 3600) return `last seen ${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `last seen ${Math.floor(diff / 3600)}h ago`;
    return `last seen ${Math.floor(diff / 86400)}d ago`;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowNewMessageIndicator(false);
  };

  const scrollToMessage = (messageId: string) => {
    const element = messageRefs.current[messageId];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('bg-yellow-100');
      setTimeout(() => element.classList.remove('bg-yellow-100'), 2000);
    }
  };

  useEffect(() => {
    if (searchQuery.trim()) {
      const results = visibleMessages
        .filter(msg => msg.text?.toLowerCase().includes(searchQuery.toLowerCase()))
        .map(msg => msg.id);
      setSearchResults(results);
      setCurrentSearchIndex(0);
      if (results.length > 0) scrollToMessage(results[0]);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, visibleMessages]);

  const navigateSearch = (direction: 'next' | 'prev') => {
    if (searchResults.length === 0) return;
    const newIndex = direction === 'next' 
      ? (currentSearchIndex + 1) % searchResults.length
      : currentSearchIndex === 0 ? searchResults.length - 1 : currentSearchIndex - 1;
    setCurrentSearchIndex(newIndex);
    scrollToMessage(searchResults[newIndex]);
  };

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

  // Load custom stickers from localStorage
  useEffect(() => {
    if (!user) return;
    const savedStickers = localStorage.getItem(`customStickers_${user.uid}`);
    if (savedStickers) {
      setCustomStickers(JSON.parse(savedStickers));
    }
  }, [user]);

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

  // Voice recording functions — uses Date.now() for accurate elapsed time
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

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

      // Use Date.now() difference instead of counter for accurate timing
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(Math.floor((Date.now() - recordingStartTimeRef.current) / 1000));
      }, 200); // Update more frequently for smoother display
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: "❌ Error",
        description: "Could not access microphone. Please allow microphone access.",
        variant: "destructive",
      });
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
      // Remove the onstop handler to prevent setting audioBlob
      mediaRecorderRef.current.onstop = () => {
        // Stop all tracks without saving
        mediaRecorderRef.current = null;
      };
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

  // Toggle recording on mic tap
  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const sendVoiceMessage = async () => {
    if (!audioBlob || !user) return;

    setUploading(true);
    try {
      const voiceFile = new File([audioBlob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const cloudinaryUrl = await uploadToCloudinary(voiceFile);

      const messageData: any = {
        text: '',
        senderId: user.uid,
        senderName: user.displayName || 'User',
        senderPhoto: user.photoURL || '',
        timestamp: Date.now(),
        isAdmin: false,
        read: false,
        voiceUrl: cloudinaryUrl,
        voiceDuration: recordingTime,
      };

      await push(ref(realtimeDb, `chats/${chatId}/messages`), messageData);
      
      setAudioBlob(null);
      setRecordingTime(0);
      
      toast({
        title: "✨ Voice message sent!",
        description: "Your voice message was delivered",
        duration: 2000,
      });
    } catch (error) {
      console.error('Error sending voice message:', error);
      toast({
        title: "❌ Error",
        description: "Failed to send voice message",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleStickerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "❌ Error",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    try {
      const cloudinaryUrl = await uploadToCloudinary(file);
      const newStickers = [...customStickers, cloudinaryUrl];
      setCustomStickers(newStickers);
      localStorage.setItem(`customStickers_${user.uid}`, JSON.stringify(newStickers));
      
      toast({
        title: "✨ Sticker added!",
        description: "Your custom sticker is ready to use",
        duration: 2000,
      });
    } catch (error) {
      console.error('Error uploading sticker:', error);
      toast({
        title: "❌ Error",
        description: "Failed to upload sticker",
        variant: "destructive",
      });
    }
  };

  const sendSticker = async (stickerUrl: string) => {
    if (!user) return;

    setUploading(true);
    try {
      const messageData: any = {
        text: '',
        senderId: user.uid,
        senderName: user.displayName || 'User',
        senderPhoto: user.photoURL || '',
        timestamp: Date.now(),
        isAdmin: false,
        read: false,
        stickerUrl: stickerUrl,
      };

      await push(ref(realtimeDb, `chats/${chatId}/messages`), messageData);
      setShowStickerPicker(false);
      
      toast({
        title: "✨ Sticker sent!",
        description: "Your sticker was delivered",
        duration: 2000,
      });
    } catch (error) {
      console.error('Error sending sticker:', error);
      toast({
        title: "❌ Error",
        description: "Failed to send sticker",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const downloadMedia = (url: string, filename: string) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast({
        title: "✅ Downloaded!",
        description: "Media saved to your device",
        duration: 2000,
      });
    } catch (error) {
      console.error('Error downloading media:', error);
      toast({
        title: "❌ Error",
        description: "Failed to download media",
        variant: "destructive",
      });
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

  const addReaction = async (messageId: string, emoji: string) => {
    if (!user) return;
    const message = visibleMessages.find(msg => msg.id === messageId);
    if (!message) return;
    
    const reactions = { ...(message.reactions || {}) };
    const emojiReactions = reactions[emoji] || [];
    
    if (emojiReactions.includes(user.uid)) {
      const newReactions = emojiReactions.filter(uid => uid !== user.uid);
      if (newReactions.length === 0) delete reactions[emoji];
      else reactions[emoji] = newReactions;
    } else {
      reactions[emoji] = [...emojiReactions, user.uid];
    }
    
    await update(ref(realtimeDb, `chats/${chatId}/messages/${messageId}`), { reactions });
    setActiveMessage(null);
  };

  const sendMessage = async () => {
    if ((!newMessage.trim() && !selectedImage) || !user) return;

    setUploading(true);
    set(ref(realtimeDb, `chats/${chatId}/typing/user`), false);

    if (editingMessage) {
      await update(ref(realtimeDb, `chats/${chatId}/messages/${editingMessage.id}`), {
        text: newMessage.trim(),
        edited: true,
        editedAt: Date.now()
      });
      setEditingMessage(null);
      setNewMessage('');
      setUploading(false);
      return;
    }

    try {
      let fileData = selectedImage ? await uploadFile(selectedImage) : null;

      const messageData: any = {
        text: newMessage.trim(),
        senderId: user.uid,
        senderName: user.displayName || 'User',
        senderPhoto: user.photoURL || '',
        timestamp: Date.now(),
        isAdmin: false,
        read: false,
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

      if (replyingTo) {
        messageData.replyTo = {
          id: replyingTo.id,
          text: replyingTo.text,
          senderName: replyingTo.senderName,
        };
      }

      await push(ref(realtimeDb, `chats/${chatId}/messages`), messageData);
      
      toast({
        title: "✨ Message sent!",
        description: "Your message was delivered successfully",
        duration: 2000,
      });

      setNewMessage('');
      setReplyingTo(null);
      setSelectedImage(null);
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (imagePreview && imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
      scrollToBottom();
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "❌ Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!user) return;
    await remove(ref(realtimeDb, `chats/${chatId}/messages/${messageId}`));
    setActiveMessage(null);
    toast({
      title: "🗑️ Message deleted",
      description: "Message has been removed",
      duration: 2000,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "📋 Copied!",
      description: "Text copied to clipboard",
      duration: 2000,
    });
  };

  const extractLinks = (text: string): { text: string; isLink: boolean }[] => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts: { text: string; isLink: boolean }[] = [];
    let lastIndex = 0;
    let match;

    while ((match = urlRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ text: text.slice(lastIndex, match.index), isLink: false });
      }
      parts.push({ text: match[0], isLink: true });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push({ text: text.slice(lastIndex), isLink: false });
    }

    return parts.length > 0 ? parts : [{ text, isLink: false }];
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const shouldShowDate = (msg: Message, prevMsg?: Message) => {
    if (!prevMsg) return true;
    return new Date(msg.timestamp).toDateString() !== new Date(prevMsg.timestamp).toDateString();
  };

  if (!user) return null;

  const reactionEmojis = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

  return (
    <>
      {/* Chat Bubble */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, rotate: -180 }}
            animate={{ 
              scale: 1, 
              rotate: 0,
              boxShadow: [
                "0 10px 30px rgba(236, 72, 153, 0.3)",
                "0 15px 40px rgba(236, 72, 153, 0.4)",
                "0 10px 30px rgba(236, 72, 153, 0.3)",
              ]
            }}
            exit={{ scale: 0, rotate: 180 }}
            whileHover={{ 
              scale: 1.1,
              boxShadow: "0 20px 50px rgba(236, 72, 153, 0.5)",
            }}
            whileTap={{ scale: 0.9 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              boxShadow: {
                duration: 2,
                repeat: Infinity,
                repeatType: "reverse"
              }
            }}
            onClick={() => setIsOpen(true)}
            className="quiet-ring fixed bottom-[max(6.25rem,calc(env(safe-area-inset-bottom,0px)+5.25rem))] right-[max(1.25rem,env(safe-area-inset-right))] z-[9999] flex h-12 items-center gap-2.5 rounded-full bg-charcoal px-5 text-[0.8125rem] font-semibold text-white shadow-float md:bottom-8 md:right-8 cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-primary" />
            </span>
            Chat
            {unreadCount > 0 && (
              <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[0.625rem] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: '40%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '40%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className={
              isMinimized
                ? 'fixed bottom-0 left-0 right-0 z-[9999] flex h-auto flex-col overflow-hidden rounded-t-[1.5rem] border border-hairline bg-card shadow-float safe-bottom md:bottom-8 md:left-auto md:right-8 md:w-[420px] md:rounded-2xl md:pb-0'
                : 'fixed inset-x-0 bottom-0 top-[max(8%,env(safe-area-inset-top,0px))] z-[9999] flex flex-col overflow-hidden rounded-t-[1.75rem] border border-hairline bg-card shadow-float md:inset-auto md:bottom-8 md:right-8 md:top-auto md:h-[min(640px,85dvh)] md:w-[420px] md:rounded-[1.5rem] lg:w-[460px]'
            }
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-hairline bg-charcoal px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20">
                  <MessageCircle className="h-4 w-4 text-primary" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">Partner chat</h3>
                  <div className="flex items-center gap-1.5">
                    <div className={`h-1.5 w-1.5 rounded-full ${adminPresence?.online ? 'bg-phase-follicular' : 'bg-white/30'}`} />
                    <p className="text-xs text-white/70">
                      {adminIsTyping ? 'typing…' : adminPresence?.online ? 'Online' : formatLastSeen(adminPresence?.lastSeen ?? null)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShowSearch(!showSearch)}
                  className={`rounded-full p-2 transition-colors ${showSearch ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="hidden rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white md:block"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => { setIsOpen(false); setIsMinimized(false); }}
                  className="rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <AnimatePresence>
              {showSearch && !isMinimized && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-b border-hairline bg-surface px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search..."
                      autoFocus
                      className="flex-1 rounded-full border border-border bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    />
                    {searchResults.length > 0 && (
                      <>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {currentSearchIndex + 1}/{searchResults.length}
                        </span>
                        <button onClick={() => navigateSearch('prev')} className="p-1.5 hover:bg-muted rounded-full">
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button onClick={() => navigateSearch('next')} className="p-1.5 hover:bg-muted rounded-full">
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            {!isMinimized && (
              <>
                <div 
                  ref={messagesContainerRef}
                  className="contain-layout custom-scrollbar flex-1 space-y-1 overflow-y-auto bg-blush/40 p-4"
                  onClick={() => setActiveMessage(null)}
                  style={{ willChange: 'scroll-position' }}
                >
                  {/* Loading indicator for older messages */}
                  {(isLoadingMore || isLoadingOlderFromServer) && (
                    <div className="flex justify-center py-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-card/80 rounded-full text-xs text-muted-foreground shadow-sm">
                        <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        Loading older messages...
                      </div>
                    </div>
                  )}
                  {!hasMoreMessages && messages.length > 0 && !isLoadingMore && !isLoadingOlderFromServer && (
                    <div className="flex justify-center py-3">
                      <span className="px-4 py-1.5 bg-card/60 rounded-full text-xs text-muted-foreground border border-border">
                        Beginning of conversation
                      </span>
                    </div>
                  )}
                  
                  {visibleMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                      <MessageCircle className="w-16 h-16 mb-3 opacity-30" />
                      <p className="font-medium">No messages yet</p>
                      <p className="text-sm">Say hello to get started!</p>
                    </div>
                  ) : (
                    visibleMessages.map((message, index) => {
                      const prevMessage = visibleMessages[index - 1];
                      const nextMessage = visibleMessages[index + 1];
                      const isGrouped = prevMessage && 
                        !message.isSystem && 
                        !prevMessage.isSystem &&
                        prevMessage.senderId === message.senderId &&
                        !shouldShowDate(message, prevMessage) &&
                        (message.timestamp - prevMessage.timestamp < 60000);
                      
                      const isLastInGroup = !nextMessage || 
                        message.isSystem ||
                        nextMessage.isSystem ||
                        nextMessage.senderId !== message.senderId ||
                        shouldShowDate(nextMessage, message) ||
                        (nextMessage.timestamp - message.timestamp >= 60000);

                      const isActive = activeMessage === message.id;
                      const isUserMessage = message.senderId === user?.uid;
                      const messageParts = extractLinks(message.text);

                      return (
                        <div key={message.id}>
                          {shouldShowDate(message, prevMessage) && (
                            <div className="flex justify-center py-2">
                              <span className="px-4 py-1.5 bg-card rounded-full text-xs text-muted-foreground font-medium shadow-sm border border-border">
                                {formatDate(message.timestamp)}
                              </span>
                            </div>
                          )}

                          {message.isSystem ? (
                            <div className="flex justify-center py-1">
                              <span className="px-4 py-2 bg-muted rounded-xl text-xs text-muted-foreground border border-border">
                                {message.text}
                              </span>
                            </div>
                          ) : (
                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{
                                type: "spring",
                                stiffness: 500,
                                damping: 30
                              }}
                            >
                              <SwipeableMessage
                                message={message}
                                isUserMessage={isUserMessage}
                                isGrouped={isGrouped}
                                isLastInGroup={isLastInGroup}
                                isActive={isActive}
                                messageParts={messageParts}
                                onSwipe={() => setReplyingTo(message)}
                                onClick={() => setActiveMessage(isActive ? null : message.id)}
                                onReact={(emoji) => addReaction(message.id, emoji)}
                                onCopy={() => copyToClipboard(message.text)}
                                onDelete={() => deleteMessage(message.id)}
                                onEdit={() => { setEditingMessage(message); setNewMessage(message.text); setActiveMessage(null); }}
                                onReply={() => { setReplyingTo(message); setActiveMessage(null); }}
                                onScrollTo={() => scrollToMessage(message.replyTo!.id)}
                                onImagePreview={(url: string) => setImagePreviewUrl(url)}
                                onVideoPreview={(url: string) => setVideoPreviewUrl(url)}
                                onDownloadMedia={downloadMedia}
                                formatTime={formatTime}
                                user={user}
                                isAdmin={isAdmin}
                                reactionEmojis={reactionEmojis}
                                messageRef={(el) => (messageRefs.current[message.id] = el)}
                              />
                            </motion.div>
                          )}
                        </div>
                      );
                    })
                  )}

                  {/* Typing indicator */}
                  {adminIsTyping && (
                    <div className="flex justify-start mt-1">
                      <div className="flex items-end gap-1">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center shadow-sm">
                          <User className="w-3 h-3 text-muted-foreground" />
                        </div>
                        <div className="bg-card border border-border px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm">
                          <div className="flex gap-1">
                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* New Message Indicator */}
                <AnimatePresence>
                  {showNewMessageIndicator && (
                    <motion.button
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      onClick={scrollToBottom}
                      className="absolute bottom-24 left-1/2 transform -translate-x-1/2 bg-primary text-white px-5 py-2.5 rounded-full shadow-lg hover:shadow-xl flex items-center gap-2 text-sm font-medium z-10 border border-white/20"
                    >
                      <ArrowDown className="w-4 h-4" />
                      New message
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Input Area */}
                <div className="safe-bottom border-t border-border bg-card px-4 pt-4">
                  {/* Edit/Reply indicator */}
                  {(editingMessage || replyingTo) && (
                    <div className={`mb-3 px-3 py-2.5 rounded-xl border-l-4 flex items-center justify-between shadow-sm ${
                      editingMessage ? 'bg-blue-50 border-blue-500' : 'bg-coral-soft border-primary'
                    }`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">
                          {editingMessage ? 'Editing' : `Reply to ${replyingTo?.senderName}`}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {editingMessage?.text || replyingTo?.text}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setEditingMessage(null);
                          setReplyingTo(null);
                          setNewMessage('');
                        }}
                        className="p-1 hover:bg-muted rounded-full"
                      >
                        <X className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </div>
                  )}

                  {/* Preview */}
                  {(imagePreview || selectedImage) && (
                    <div className="mb-3 flex items-center gap-3 p-3 bg-gradient-to-br from-surface to-muted rounded-xl border border-border shadow-sm">
                      {imagePreview ? (
                        <img src={imagePreview} alt="" className="h-14 w-14 object-cover rounded-lg shadow-sm" />
                      ) : (
                        <>
                          <div className="w-14 h-14 bg-card rounded-lg flex items-center justify-center shadow-sm">
                            <FileText className="w-7 h-7 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground font-medium truncate">{selectedImage?.name}</p>
                            <p className="text-xs text-muted-foreground">{selectedImage ? (selectedImage.size / 1024).toFixed(1) : '0'} KB</p>
                          </div>
                        </>
                      )}
                      <button
                        onClick={() => {
                          setSelectedImage(null);
                          setImagePreview(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                          if (imagePreview && imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
                        }}
                        className="p-2 hover:bg-card rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </div>
                  )}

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
                          {/* Animated recording dot */}
                          <motion.div
                            animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                            className="w-3 h-3 bg-red-500 rounded-full flex-shrink-0"
                          />
                          
                          {/* Animated waveform bars */}
                          <div className="flex items-center gap-[3px] flex-1">
                            {Array.from({ length: 24 }).map((_, i) => (
                              <motion.div
                                key={i}
                                animate={{ 
                                  height: [4, Math.random() * 20 + 6, 4],
                                }}
                                transition={{
                                  duration: 0.5 + Math.random() * 0.5,
                                  repeat: Infinity,
                                  repeatType: "reverse",
                                  delay: i * 0.05,
                                }}
                                className="w-[3px] bg-red-400 rounded-full"
                                style={{ minHeight: 4 }}
                              />
                            ))}
                          </div>

                          {/* Timer */}
                          <span className="text-sm font-mono font-semibold text-red-600 flex-shrink-0 min-w-[40px] text-right tabular-nums">
                            {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                          </span>
                          
                          {/* Cancel button */}
                          <button
                            onClick={cancelRecording}
                            className="p-1.5 hover:bg-red-100 rounded-full transition-colors flex-shrink-0"
                          >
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
                        <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-coral-soft to-lavender-soft rounded-2xl border border-hairline">
                          <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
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
                            className="px-4 py-1.5 bg-primary text-white text-xs font-semibold rounded-full shadow-md disabled:opacity-50 transition-all"
                          >
                            {uploading ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              'Send'
                            )}
                          </motion.button>
                          <button
                            onClick={() => { setAudioBlob(null); setRecordingTime(0); }}
                            className="p-1.5 hover:bg-coral-soft rounded-full transition-colors flex-shrink-0"
                          >
                            <X className="w-4 h-4 text-primary" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Input row - Minimalistic */}
                  <div className="flex items-center gap-2">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileSelect} 
                      accept="image/*,.pdf,.doc,.docx,.txt,.zip,.xlsx,.ppt,.pptx" 
                      className="hidden" 
                    />
                    <input 
                      type="file" 
                      ref={videoInputRef} 
                      onChange={handleFileSelect} 
                      accept="video/*" 
                      className="hidden" 
                    />
                    <input 
                      type="file" 
                      ref={stickerInputRef} 
                      onChange={handleStickerUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    
                    {/* Plus Button with Popup */}
                    <div className="relative" ref={attachMenuRef}>
                      <button
                        onClick={() => setShowAttachMenu(!showAttachMenu)}
                        className={`w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-full transition-colors ${
                          showAttachMenu 
                            ? 'bg-primary text-white' 
                            : 'bg-muted text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Plus className="w-5 h-5" />
                      </button>

                      <AnimatePresence>
                        {showAttachMenu && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 4 }}
                            className="absolute bottom-full left-0 mb-2 z-50 flex flex-col gap-2"
                          >
                            {[
                              { icon: <ImageIcon className="w-5 h-5" />, bg: 'bg-pink-100', color: 'text-pink-600', title: 'Photo', action: () => fileInputRef.current?.click() },
                              { icon: <Video className="w-5 h-5" />, bg: 'bg-lavender-soft', color: 'text-lavender', title: 'Video', action: () => videoInputRef.current?.click() },
                              { icon: <FileText className="w-5 h-5" />, bg: 'bg-blue-100', color: 'text-blue-600', title: 'File', action: () => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = '.pdf,.doc,.docx,.txt,.zip,.xlsx,.ppt,.pptx';
                                input.onchange = (e: any) => handleFileSelect(e);
                                input.click();
                              }},
                              { icon: <Smile className="w-5 h-5" />, bg: 'bg-orange-100', color: 'text-orange-600', title: 'Emoji', action: () => setShowEmojiPicker(true) },
                            ].map(({ icon, bg, color, title, action }) => (
                              <motion.button
                                key={title}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => { action(); setShowAttachMenu(false); }}
                                className={`w-11 h-11 flex items-center justify-center rounded-xl ${bg} ${color} shadow-sm hover:shadow-md transition-all`}
                                title={title}
                              >
                                {icon}
                              </motion.button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => {
                        const value = e.target.value;
                        setNewMessage(value);
                        if (value.trim()) {
                          handleTyping();
                        }
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
                      placeholder="Message..."
                      className="flex-1 min-w-0 px-4 py-2.5 bg-muted rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-card transition-all"
                      autoComplete="off"
                    />
                    
                    {newMessage.trim() || selectedImage ? (
                      <button
                        onClick={sendMessage}
                        disabled={uploading}
                        className="w-9 h-9 flex-shrink-0 bg-primary rounded-full flex items-center justify-center text-white disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-md hover:scale-105 active:scale-95 transition-all"
                      >
                        {uploading ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </button>
                    ) : (
                      <motion.button
                        onClick={toggleRecording}
                        whileTap={{ scale: 0.9 }}
                        className={`w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-white transition-all ${
                          isRecording 
                            ? 'bg-red-500 shadow-md' 
                            : 'bg-primary hover:shadow-md hover:scale-105'
                        }`}
                      >
                        {isRecording ? (
                          <motion.div
                            animate={{ scale: [1, 1.15, 1] }}
                            transition={{ duration: 1, repeat: Infinity }}
                          >
                            <div className="w-3 h-3 bg-card rounded-sm" />
                          </motion.div>
                        ) : (
                          <Mic className="w-4 h-4" />
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>

                {/* Sticker Picker */}
                <AnimatePresence>
                  {showStickerPicker && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-20 left-0 right-0 mx-3 bg-card rounded-2xl shadow-2xl border p-4 max-h-64 overflow-y-auto"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm">Stickers</h3>
                        <button
                          onClick={() => stickerInputRef.current?.click()}
                          className="px-3 py-1 bg-primary text-white text-xs rounded-full hover:bg-primary/90 transition-colors"
                        >
                          + Add Custom
                        </button>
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
                              className="aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-primary transition-all"
                            >
                              <img src={sticker} alt="Sticker" className="w-full h-full object-cover" />
                            </motion.button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Emoji Picker */}
                <AnimatePresence>
                  {showEmojiPicker && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-20 left-0 right-0 mx-3 bg-card rounded-2xl shadow-2xl border p-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-sm">Quick Emojis</h3>
                        <button
                          onClick={() => setShowEmojiPicker(false)}
                          className="p-1 hover:bg-muted rounded-full"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-8 gap-2">
                        {['😊', '😂', '❤️', '🔥', '👍', '🎉', '😍', '🥰', '😢', '😮', '🤔', '👏', '🙏', '💪', '✨', '🌟'].map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => {
                              setNewMessage(prev => prev + emoji);
                              setShowEmojiPicker(false);
                            }}
                            className="text-2xl hover:bg-muted rounded-lg p-2 transition-colors active:scale-90"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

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
              <img
                src={imagePreviewUrl}
                alt="Preview"
                className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
              />
              <button
                onClick={() => setImagePreviewUrl(null)}
                className="absolute top-4 right-4 w-10 h-10 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="absolute bottom-4 right-4">
                <button
                  onClick={() => downloadMedia(imagePreviewUrl, 'image.jpg')}
                  className="px-5 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-full flex items-center gap-2 text-white transition-all text-sm font-medium active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  Save image
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Preview Modal */}
      <AnimatePresence>
        {videoPreviewUrl && (
          <VideoPreviewModal
            videoUrl={videoPreviewUrl}
            onClose={() => setVideoPreviewUrl(null)}
            onDownload={(url) => downloadMedia(url, 'video.mp4')}
          />
        )}
      </AnimatePresence>
    </>
  );
};

// Swipeable Message Component with lag-free slide-to-reply using touch events
const SwipeableMessage = ({ 
  message, 
  isUserMessage, 
  isGrouped, 
  isLastInGroup, 
  isActive,
  messageParts,
  onSwipe, 
  onClick, 
  onReact, 
  onCopy, 
  onDelete, 
  onEdit, 
  onReply,
  onScrollTo,
  onImagePreview,
  onVideoPreview,
  onDownloadMedia,
  formatTime, 
  user,
  isAdmin,
  reactionEmojis,
  messageRef
}: any) => {
  const [translateX, setTranslateX] = useState(0);
  const [startX, setStartX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - startX;
    // Only allow right swipe, max 60px
    const newTranslate = Math.max(0, Math.min(60, diff));
    setTranslateX(newTranslate);
  }, [isSwiping, startX]);

  const handleTouchEnd = useCallback(() => {
    if (translateX > 40) {
      onSwipe();
    }
    setTranslateX(0);
    setIsSwiping(false);
  }, [translateX, onSwipe]);

  // Mouse events for desktop
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setStartX(e.clientX);
    setIsSwiping(true);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isSwiping) return;
    const diff = e.clientX - startX;
    const newTranslate = Math.max(0, Math.min(60, diff));
    setTranslateX(newTranslate);
  }, [isSwiping, startX]);

  const handleMouseUp = useCallback(() => {
    if (translateX > 40) {
      onSwipe();
    }
    setTranslateX(0);
    setIsSwiping(false);
  }, [translateX, onSwipe]);

  const handleMouseLeave = useCallback(() => {
    if (isSwiping) {
      setTranslateX(0);
      setIsSwiping(false);
    }
  }, [isSwiping]);

  const replyIconOpacity = Math.min(translateX / 40, 1);
  const replyIconScale = 0.5 + (translateX / 80);

  return (
    <div
      ref={(el) => {
        containerRef.current = el;
        if (messageRef) messageRef(el);
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      style={{ 
        transform: `translateX(${translateX}px)`,
        transition: isSwiping ? 'none' : 'transform 0.15s ease-out'
      }}
      className={`flex ${message.isAdmin ? 'justify-start' : 'justify-end'} ${isGrouped ? 'mt-0.5' : 'mt-2'} rounded relative select-none touch-pan-y`}
    >
      {/* Reply Icon Indicator - Shows when swiping - Fixed positioning to prevent overlap */}
      {translateX > 5 && (
        <div
          style={{ 
            opacity: replyIconOpacity, 
            transform: `scale(${replyIconScale})`,
            transition: isSwiping ? 'none' : 'all 0.15s ease-out',
            left: message.isAdmin ? '-35px' : 'auto',
            right: message.isAdmin ? 'auto' : '-35px',
          }}
          className="absolute top-1/2 -translate-y-1/2 pointer-events-none z-10"
        >
          <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 14 4 9 9 4"></polyline>
              <path d="M20 20v-7a4 4 0 0 0-4-4H4"></path>
            </svg>
          </div>
        </div>
      )}
      
      <div className={`flex items-end gap-1.5 max-w-[85%] ${message.isAdmin ? '' : 'flex-row-reverse'}`}>
        {/* Avatar */}
        {isLastInGroup ? (
          message.senderPhoto ? (
            <img src={message.senderPhoto} alt="" className="w-5 h-5 rounded-full" />
          ) : (
            <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
              <User className="w-2.5 h-2.5 text-muted-foreground" />
            </div>
          )
        ) : (
          <div className="w-5" />
        )}

        {/* Message Content */}
        <div className="relative">
          {/* Reply indicator */}
          {message.replyTo && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onScrollTo();
              }}
              className={`mb-1 px-2 py-1 text-xs rounded-lg cursor-pointer ${
                message.isAdmin ? 'bg-card/50 border-l-2 border-border' : 'bg-black/10 border-l-2 border-white/50'
              }`}
            >
              <p className="font-medium opacity-80 text-[10px]">{message.replyTo.senderName}</p>
              <p className="truncate opacity-70">{message.replyTo.text}</p>
            </div>
          )}

          {/* Bubble */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className={`relative px-3 py-2 rounded-2xl cursor-pointer select-none shadow-sm ${
              message.isAdmin
                ? 'bg-card text-foreground rounded-bl-sm border border-border'
                : 'bg-primary text-white rounded-br-sm'
            } ${isActive ? 'ring-2 ring-pink-400 ring-offset-2' : ''}`}
          >
            {/* Sticker */}
            {message.stickerUrl && (
              <motion.img
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                src={message.stickerUrl}
                alt="Sticker"
                className="w-32 h-32 object-contain cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onImagePreview(message.stickerUrl);
                }}
              />
            )}

            {/* Image */}
            {message.imageUrl && !message.stickerUrl && (
              <img
                src={message.imageUrl}
                alt=""
                className="rounded mb-0.5 max-w-[200px] cursor-pointer hover:opacity-90 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onImagePreview(message.imageUrl);
                }}
              />
            )}

            {/* Video */}
            {message.videoUrl && (
              <div className="relative rounded-lg mb-0.5 max-w-[220px] cursor-pointer group overflow-hidden" onClick={(e) => {
                e.stopPropagation();
                onVideoPreview(message.videoUrl);
              }}>
                {message.videoThumbnail ? (
                  <img src={message.videoThumbnail} alt="Video" className="rounded-lg w-full" />
                ) : (
                  <div className="w-full h-36 bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg flex flex-col items-center justify-center gap-2">
                    <Video className="w-8 h-8 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-medium">Video</span>
                  </div>
                )}
                {/* Play overlay */}
                <div className="absolute inset-0 bg-black/25 rounded-lg flex items-center justify-center group-hover:bg-black/35 transition-colors">
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-11 h-11 bg-card/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg"
                  >
                    <Play className="w-5 h-5 text-foreground ml-0.5" />
                  </motion.div>
                </div>
                {/* Download button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadMedia(message.videoUrl, message.fileName || 'video.mp4');
                  }}
                  className="absolute top-1.5 right-1.5 w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all active:scale-90"
                >
                  <Download className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            )}

            {/* Voice Message */}
            {message.voiceUrl && (
              <VoiceMessagePlayer 
                voiceUrl={message.voiceUrl} 
                duration={message.voiceDuration || 0}
                isAdmin={message.isAdmin}
              />
            )}

            {/* File */}
            {message.fileUrl && !message.videoUrl && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onDownloadMedia(message.fileUrl, message.fileName || 'file');
                }}
                className={`flex items-center gap-1.5 p-2 rounded-lg mb-0.5 text-[11px] cursor-pointer transition-colors ${
                  message.isAdmin ? 'bg-muted hover:bg-muted' : 'bg-white/20 hover:bg-white/30'
                }`}
              >
                <FileText className="w-4 h-4 flex-shrink-0" />
                <span className="truncate flex-1 font-medium">{message.fileName}</span>
                <Download className="w-3.5 h-3.5 flex-shrink-0 opacity-60" />
              </div>
            )}

            {/* Text with links and inline time - Check if text is only emojis */}
            <div className="flex items-end gap-1.5">
              {message.text && (
                <span className={`leading-snug break-words whitespace-pre-wrap overflow-wrap-anywhere word-break-break-word max-w-full ${
                  isOnlyEmojis(message.text) ? getEmojiSize(message.text) : 'text-[13px]'
                }`}>
                  {messageParts.map((part: any, idx: number) => 
                    part.isLink ? (
                      <a
                        key={idx}
                        href={part.text}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className={`underline break-all ${message.isAdmin ? 'text-blue-600' : 'text-white'}`}
                      >
                        {part.text}
                      </a>
                    ) : (
                      <span key={idx}>{part.text}</span>
                    )
                  )}
                </span>
              )}
              {(message.text || message.fileUrl) && (
                <span className={`text-[8px] whitespace-nowrap flex-shrink-0 ${message.isAdmin ? 'text-muted-foreground' : 'text-white/50'}`}>
                  {formatTime(message.timestamp)}
                  {!message.isAdmin && (
                    message.read ? (
                      <CheckCheck className="w-2.5 h-2.5 inline ml-0.5 text-blue-300" />
                    ) : (
                      <Check className="w-2.5 h-2.5 inline ml-0.5 text-white/40" />
                    )
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Reactions display */}
          {message.reactions && Object.keys(message.reactions).length > 0 && (
            <div className={`flex flex-wrap gap-0.5 mt-0.5 ${message.isAdmin ? '' : 'justify-end'}`}>
              {Object.entries(message.reactions).map(([emoji, users]: [string, any]) => (
                <button
                  key={emoji}
                  onClick={(e) => {
                    e.stopPropagation();
                    onReact(emoji);
                  }}
                  className={`px-1 py-0.5 rounded-full text-[10px] flex items-center gap-0.5 bg-card/90 shadow-sm ${
                    users.includes(user?.uid || '') ? 'ring-1 ring-pink-400' : ''
                  }`}
                >
                  <span>{emoji}</span>
                  {users.length > 1 && <span className="text-[9px] text-muted-foreground">{users.length}</span>}
                </button>
              ))}
            </div>
          )}

          {/* Action Menu */}
          <AnimatePresence>
            {isActive && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`fixed z-[9999] bg-card rounded-xl shadow-2xl border ${
                  message.isAdmin ? 'left-4' : 'right-4'
                }`}
                style={{ 
                  bottom: '80px',
                  maxWidth: '90vw',
                  width: 'auto'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Reactions row */}
                <div className="flex p-1.5 border-b justify-center gap-0.5">
                  {reactionEmojis.map((emoji: string) => (
                    <button
                      key={emoji}
                      onClick={() => onReact(emoji)}
                      className="w-7 h-7 hover:bg-muted rounded-lg flex items-center justify-center text-sm active:scale-90 transition-all"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {/* Actions */}
                <div className="flex p-1 gap-0.5">
                  <button
                    onClick={onReply}
                    className="py-2 px-3 text-foreground hover:bg-surface rounded-lg whitespace-nowrap font-medium text-xs transition-colors"
                  >
                    Reply
                  </button>
                  <button
                    onClick={onCopy}
                    className="py-2 px-3 text-foreground hover:bg-surface rounded-lg flex items-center gap-1 whitespace-nowrap font-medium text-xs transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                  {isUserMessage && (
                    <>
                      <button
                        onClick={onEdit}
                        className="py-2 px-3 text-blue-600 hover:bg-blue-50 rounded-lg whitespace-nowrap font-medium text-xs transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={onDelete}
                        className="py-2 px-3 text-red-600 hover:bg-red-50 rounded-lg whitespace-nowrap font-medium text-xs transition-colors"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  {/* Admin can delete any message */}
                  {!isUserMessage && isAdmin && (
                    <button
                      onClick={onDelete}
                      className="py-2 px-3 text-red-600 hover:bg-red-50 rounded-lg whitespace-nowrap font-medium text-xs transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// Helper function to check if text contains only emojis
const isOnlyEmojis = (text: string): boolean => {
  const emojiRegex = /^[\p{Emoji}\s]+$/u;
  return emojiRegex.test(text.trim());
};

// Helper function to get emoji size based on count
const getEmojiSize = (text: string): string => {
  const emojiCount = [...text.trim()].filter(char => /\p{Emoji}/u.test(char)).length;
  if (emojiCount === 1) return 'text-6xl'; // 60px
  if (emojiCount === 2) return 'text-5xl'; // 48px
  if (emojiCount === 3) return 'text-4xl'; // 36px
  if (emojiCount === 4) return 'text-3xl'; // 30px
  if (emojiCount === 5) return 'text-2xl'; // 24px
  return 'text-[13px]'; // Default size for more than 5
};

// Video Preview Modal — robust base64-to-blob, loading state, download
const VideoPreviewModal = ({ videoUrl, onClose, onDownload }: { videoUrl: string; onClose: () => void; onDownload: (url: string) => void }) => {
  const [objectUrl, setObjectUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let url: string | undefined;
    setIsLoading(true);
    setError(false);

    setObjectUrl(videoUrl);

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
        {/* Loading spinner */}
        {isLoading && !error && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        )}

        {/* Error state */}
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
              ref={videoRef}
              src={objectUrl}
              controls
              autoPlay
              playsInline
              onCanPlay={handleVideoReady}
              onError={handleVideoError}
              className={`max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl w-full transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
            />

            {/* Bottom controls bar */}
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

        {/* Close button */}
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


// Generate consistent waveform bars from a seed (voice URL hash)
const generateWaveform = (seed: string, barCount: number = 32): number[] => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  const bars: number[] = [];
  for (let i = 0; i < barCount; i++) {
    hash = ((hash << 5) - hash) + i;
    hash |= 0;
    // Generate heights between 0.15 and 1, with a natural wave shape
    const base = (Math.abs(Math.sin(i * 0.5 + (hash % 100) * 0.01)) * 0.6 + 0.2);
    const variance = (Math.abs((hash >> (i % 16)) % 100) / 100) * 0.3;
    bars.push(Math.min(1, base + variance));
  }
  return bars;
};

// Voice Message Player Component — waveform style, no download button
const VoiceMessagePlayer = ({ voiceUrl, duration: propDuration, isAdmin }: any) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [realDuration, setRealDuration] = useState<number>(propDuration || 0);
  const [objectUrl, setObjectUrl] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);
  const waveform = useMemo(() => generateWaveform(voiceUrl?.slice(-40) || '', 28), [voiceUrl]);

  useEffect(() => {
    if (!voiceUrl) return;
    setObjectUrl(voiceUrl);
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
      isAdmin ? 'bg-surface' : 'bg-white/10'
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
      {/* Play/Pause button */}
      <button
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
          isAdmin
            ? 'bg-primary shadow-md shadow-card'
            : 'bg-white/25 hover:bg-white/35'
        }`}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 text-white" />
        ) : (
          <Play className="w-4 h-4 text-white ml-0.5" />
        )}
      </button>

      {/* Waveform + time */}
      <div className="flex-1 min-w-0">
        {/* Waveform bars */}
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
                    ? isAdmin ? 'bg-primary' : 'bg-card'
                    : isAdmin ? 'bg-surface-strong' : 'bg-white/25'
                }`}
                style={{ height: `${height * 100}%`, minHeight: 3 }}
              />
            );
          })}
        </div>
        {/* Time */}
        <div className="flex items-center justify-between mt-1">
          <span className={`text-[10px] font-mono tabular-nums ${isAdmin ? 'text-muted-foreground' : 'text-white/60'}`}>
            {isPlaying || currentTime > 0 ? formatDuration(currentTime) : formatDuration(realDuration)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default LiveChat;
