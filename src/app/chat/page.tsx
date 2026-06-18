"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTTS } from "@/hooks/useTTS";

interface Message {
  id: string;
  role: "user" | "system";
  content: string;
  timestamp: string;
  userId?: string;
}

interface Conversation {
  id: string;
  title: string;
  mode: "moon" | "chen";
}

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionResultItem;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionEventType {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEventType {
  error?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  start: () => void;
  stop: () => void;
  onstart: () => void;
  onspeechstart: () => void;
  onresult: (event: SpeechRecognitionEventType) => void;
  onnomatch: () => void;
  onerror: (event: SpeechRecognitionErrorEventType) => void;
  onspeechend: () => void;
  onend: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const PROMPT_LIMIT = 5;
const STORAGE_KEY = "aura-guest-prompts";

function renderInlineCode(text: string) {
  const parts = text.split('`');
  if (parts.length === 1) {
    return text;
  }
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return (
        <code
          key={index}
          style={{
            fontFamily: "JetBrains Mono",
            background: "rgba(255, 255, 255, 0.08)",
            padding: "2px 6px",
            borderRadius: "4px",
            fontSize: "0.9em",
            color: "var(--accent)",
          }}
        >
          {part}
        </code>
      );
    }
    return part;
  });
}

function renderTextWithFormatting(text: string) {
  const parts = text.split(/\*\*|__/);
  if (parts.length === 1) {
    return renderInlineCode(text);
  }
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return (
        <strong key={index} style={{ fontWeight: 700 }} className="text-white">
          {renderInlineCode(part)}
        </strong>
      );
    }
    return renderInlineCode(part);
  });
}

function parseMessageAction(content: string): { text: string; actionUrl: string | null } {
  // Strip out any case-insensitive [ACTION: NONE] tags
  const cleanContent = content.replace(/\[ACTION:\s*NONE\s*\]/i, "").trim();

  const actionRegex = /\[ACTION:\s*OPEN_URL\s*\|\s*([^\]]+)\]/i;
  const match = actionRegex.exec(cleanContent);
  if (match) {
    return {
      text: cleanContent.replace(actionRegex, "").trim(),
      actionUrl: match[1].trim(),
    };
  }
  return {
    text: cleanContent,
    actionUrl: null,
  };
}

function formatMessage(content: string) {
  if (content.endsWith("typing...")) {
    return <span>{content}</span>;
  }

  const lines = content.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let currentListItems: React.ReactNode[] = [];
  let listType: "bullet" | "number" | null = null;
  let keyCounter = 0;

  const pushCurrentList = () => {
    if (currentListItems.length > 0) {
      if (listType === "bullet") {
        renderedElements.push(
          <ul key={`list-${keyCounter++}`} className="list-disc pl-6 space-y-1.5 my-2 cursor-default">
            {currentListItems}
          </ul>
        );
      } else if (listType === "number") {
        renderedElements.push(
          <ol key={`list-${keyCounter++}`} className="list-decimal pl-6 space-y-1.5 my-2 cursor-default">
            {currentListItems}
          </ol>
        );
      }
      currentListItems = [];
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Check if line is bullet list item
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (listType !== "bullet") {
        pushCurrentList();
        listType = "bullet";
      }
      const cleanLine = trimmed.replace(/^[-*]\s+/, '');
      currentListItems.push(
        <li key={`li-${i}`} className="leading-relaxed">
          {renderTextWithFormatting(cleanLine)}
        </li>
      );
    } 
    // Check if line is numbered list item
    else if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== "number") {
        pushCurrentList();
        listType = "number";
      }
      const cleanLine = trimmed.replace(/^\d+\.\s+/, '');
      currentListItems.push(
        <li key={`li-${i}`} className="leading-relaxed">
          {renderTextWithFormatting(cleanLine)}
        </li>
      );
    } 
    // Regular line or empty line
    else {
      pushCurrentList();
      if (trimmed === "") {
        renderedElements.push(<div key={`space-${i}`} className="h-2" />);
      } else {
        renderedElements.push(
          <p key={`p-${i}`} className="leading-relaxed my-1 cursor-default">
            {renderTextWithFormatting(line)}
          </p>
        );
      }
    }
  }

  // Push any trailing list items
  pushCurrentList();

  return <div className="space-y-1">{renderedElements}</div>;
}

export default function ChatPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [promptCount, setPromptCount] = useState(0);
  const [isLimited, setIsLimited] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [autoSpeak] = useState(true);
  const [currentAgent, setCurrentAgent] = useState<'moon' | 'chen'>('moon');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [errorLog, setErrorLog] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleError = (e: ErrorEvent) => {
        setErrorLog((prev) => [...prev, `Window Error: ${e.message} at ${e.filename}:${e.lineno}`]);
      };
      window.addEventListener("error", handleError);
      return () => window.removeEventListener("error", handleError);
    }
  }, []);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);

  const openDeleteModal = (conversationId: string) => {
    setActiveConversationMenuId(null);
    setConversationToDelete(conversationId);
    setShowDeleteModal(true);
  };

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const agentMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechRecognitionError, setSpeechRecognitionError] = useState("");
  const [speechRecognitionMessage, setSpeechRecognitionMessage] = useState("");
  const [speechRecognitionTranscript, setSpeechRecognitionTranscript] = useState("");
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isCancelledRef = useRef(false);

  const cancelListening = useCallback(() => {
    isCancelledRef.current = true;
    recognitionRef.current?.stop();
    setIsListening(false);
    setInput("");
    setSpeechRecognitionTranscript("");
    setSpeechRecognitionMessage("Voice input cancelled.");
  }, []);

  const sendMessageRef = useRef<() => void>(() => {});
  const { speak } = useTTS(currentAgent as 'moon' | 'chen');

  /**
   * Stop any ongoing speech synthesis
   */
  const stopSpeech = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const supported =
        !!((window as unknown as SpeechRecognitionWindow).SpeechRecognition ||
          (window as unknown as SpeechRecognitionWindow).webkitSpeechRecognition);
      setSpeechRecognitionSupported(supported);
    }
  }, []);

  /**
   * Handle voice button click to toggle speech
   */
  const handleVoiceButtonClick = useCallback(() => {
    // Check if speech synthesis is currently active
    const isSpeaking = window.speechSynthesis?.speaking;
    
    if (isSpeaking) {
      // Stop ongoing speech
      stopSpeech();
    } else {
      // Speak last assistant message
      const assistantMessages = messages.filter(
        (m) => m.role === "system" && !m.content.endsWith("typing...")
      );
      if (assistantMessages.length > 0) {
        const lastMsg = assistantMessages[assistantMessages.length - 1];
        speak(lastMsg.content);
      }
    }
  }, [messages, speak, stopSpeech]);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as unknown as SpeechRecognitionWindow).SpeechRecognition ||
      (window as unknown as SpeechRecognitionWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechRecognitionError('Speech recognition is not supported in this browser. Use Chrome, Edge, or Safari with Web Speech support.')
      setSpeechRecognitionMessage("")
      return
    }

    setSpeechRecognitionError("")
    setSpeechRecognitionMessage('Listening... speak now and your message will be sent automatically.')
    setSpeechRecognitionTranscript("")
    setIsListening(true)
    setInput('') // Clear input when starting to listen
    isCancelledRef.current = false;

    let recognizedTranscript = ''
    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.lang = 'en-US'

    recognition.onstart = () => {
      setIsListening(true)
      setSpeechRecognitionMessage('Listening...')
    }

    recognition.onspeechstart = () => {
      setSpeechRecognitionMessage('Speech detected. Processing...')
    }

    recognition.onresult = (event: SpeechRecognitionEventType) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript
        }
      }
      transcript = transcript.trim()
      if (transcript) {
        // Check if it ends with "proceed moon" (case-insensitive)
        const proceedPattern = /\bproceed\s+moon\b$/i;
        if (proceedPattern.test(transcript)) {
          const cleanText = transcript.replace(proceedPattern, "").trim();
          recognizedTranscript = cleanText;
          setSpeechRecognitionTranscript(cleanText);
          setInput(cleanText);
          setSpeechRecognitionMessage('Trigger "proceed moon" detected. Sending message...');
          recognition.stop();
          return;
        }

        recognizedTranscript = transcript
        setSpeechRecognitionTranscript(transcript)
        setInput(transcript)
        setSpeechRecognitionMessage('Captured speech. Waiting for the end of your sentence...')
      }
    }

    recognition.onnomatch = () => {
      setSpeechRecognitionMessage('No recognizable speech detected. Try again.')
      setIsListening(false)
    }

    recognition.onerror = (event: SpeechRecognitionErrorEventType) => {
      console.error('Speech recognition error:', event)
      const errorText = event?.error === 'not-allowed'
        ? 'Microphone permission denied. Allow the browser to use the microphone.'
        : event?.error === 'no-speech'
        ? 'No speech detected. Try again and speak clearly into the microphone.'
        : 'Speech recognition failed. Please try again.'
      setSpeechRecognitionError(errorText)
      setSpeechRecognitionMessage('')
      setIsListening(false)
      setInput('')
    }

    recognition.onspeechend = () => {
      setSpeechRecognitionMessage('Speech ended. Processing input...')
    }

    recognition.onend = () => {
      if (isCancelledRef.current) {
        setSpeechRecognitionMessage("Voice input cancelled.");
        setIsListening(false);
        setInput("");
        setSpeechRecognitionTranscript("");
        return;
      }
      if (recognizedTranscript) {
        setSpeechRecognitionMessage('Final speech captured. Sending your message...')
        setTimeout(() => {
          sendMessageRef.current()
          setIsListening(false)
        }, 150)
      } else {
        setSpeechRecognitionMessage('No speech detected. Click the microphone again.')
        setIsListening(false)
      }
    }

    try {
      recognition.start()
    } catch (error) {
      console.error('Speech recognition start failed:', error)
      setSpeechRecognitionError('Unable to start voice capture. Please ensure microphone access is allowed.')
      setSpeechRecognitionMessage("")
      setIsListening(false)
    }
  }, [])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }, [])

  const loadMessagesForConversation = useCallback(async (conversationId: string) => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`);
      if (response.ok) {
        const data = (await response.json()) as Array<{
          id: string;
          role: string;
          content: string;
          createdAt: string;
        }>;
        const formattedMessages: Message[] = data.map((msg) => ({
          id: msg.id,
          role: msg.role as "user" | "system",
          content: msg.content,
          timestamp: new Date(msg.createdAt).toLocaleTimeString("en-US", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          userId: msg.role === "user" ? (session?.user?.name || session?.user?.email || undefined) : undefined,
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) return;

    const fetchConversations = async () => {
      try {
        setIsLoadingConversations(true);
        const response = await fetch("/api/conversations");
        if (response.ok) {
          const data = await response.json();
          setConversations(data);
          if (data.length > 0 && !currentConversationId) {
            setCurrentConversationId(data[0].id);
            await loadMessagesForConversation(data[0].id);
          }
        }
      } catch (error) {
        console.error("Failed to load conversations:", error);
      } finally {
        setIsLoadingConversations(false);
      }
    };

    fetchConversations();
  }, [session?.user, currentConversationId, loadMessagesForConversation]);

  const [activeConversationMenuId, setActiveConversationMenuId] = useState<string | null>(null);
  const [renameConversationId, setRenameConversationId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState("");

  const openRenameDialog = (conversationId: string, currentTitle: string) => {
    setActiveConversationMenuId(null);
    setRenameConversationId(conversationId);
    setRenameTitle(currentTitle);
  };

  const createNewConversation = async () => {
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "New Conversation",
          mode: currentAgent,
        }),
      });

      if (response.ok) {
        const newConversation = await response.json();
        setConversations((prev) => [newConversation, ...prev]);
        setCurrentConversationId(newConversation.id);
        setMessages([]);
        setSidebarOpen(false);
      }
    } catch (error) {
      console.error("Failed to create conversation:", error);
    }
  };

  const handleRenameConversation = async () => {
    if (!renameConversationId) {
      return;
    }

    const newTitle = renameTitle.trim();
    if (!newTitle) {
      return;
    }

    try {
      const response = await fetch(`/api/conversations/${renameConversationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      });

      if (response.ok) {
        const updatedConversation = await response.json();
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === renameConversationId ? { ...conv, title: updatedConversation.title } : conv
          )
        );
        if (currentConversationId === renameConversationId) {
          setCurrentConversationId(updatedConversation.id);
        }
      } else {
        const data = await response.json();
        console.error("Failed to rename conversation:", data.error);
      }
    } catch (error) {
      console.error("Rename failed:", error);
    } finally {
      setRenameConversationId(null);
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {

    try {
      const response = await fetch(`/api/conversations/${conversationId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setConversations((prev) => prev.filter((conv) => conv.id !== conversationId));
        if (currentConversationId === conversationId) {
          const remaining = conversations.filter((conv) => conv.id !== conversationId);
          if (remaining.length > 0) {
            setCurrentConversationId(remaining[0].id);
            await loadMessagesForConversation(remaining[0].id);
          } else {
            setCurrentConversationId(null);
            setMessages([]);
          }
        }
      } else {
        const data = await response.json();
        console.error("Failed to delete conversation:", data.error);
      }
    } catch (error) {
      console.error("Delete conversation failed:", error);
    } finally {
      setActiveConversationMenuId(null);
    }
  };

  const switchConversation = async (conversationId: string) => {
    // Set the agent for this conversation to the conversation's stored mode
    const conv = conversations.find((c) => c.id === conversationId);
    if (conv && conv.mode) {
      setCurrentAgent(conv.mode as 'moon' | 'chen');
    }

    setActiveConversationMenuId(null);
    setCurrentConversationId(conversationId);
    setMessages([]);
    await loadMessagesForConversation(conversationId);
    setSidebarOpen(false);
  };

  // Initialize on client side to avoid hydration mismatch
  useEffect(() => {
    if (!isHydrated) {
      if (!session?.user) {
        // Guest user - show agent-specific greeting
        const greetings = {
          moon: "Initialization complete. Hello. I am Moon, your interface for the AURA ecosystem. How may I assist your operations today?",
          chen: "Yo, what's up! I'm Chen, here to help you out with whatever you need. What can I do for you?"
        };
        setMessages([
          {
            id: "init",
            role: "system",
            content: greetings[currentAgent],
            timestamp: new Date().toLocaleTimeString("en-US", {
              hour12: false,
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
          },
        ]);
      }
      setIsHydrated(true);
    }
  }, [isHydrated, session?.user, currentAgent]);

  // Initialize prompt count from localStorage
  useEffect(() => {
    if (session?.user) {
      // User is authenticated, reset limit
      setIsLimited(false);
      setPromptCount(0);
    } else {
      // Guest user - check prompt count
      const stored = localStorage.getItem(STORAGE_KEY);
      const count = stored ? parseInt(stored) : 0;
      setPromptCount(count);
      setIsLimited(count >= PROMPT_LIMIT);
    }
  }, [session]);

  // Read saved mode from mode-select page
  useEffect(() => {
    const savedMode = localStorage.getItem('aura-mode') as 'moon' | 'chen';
    if (savedMode) setCurrentAgent(savedMode);
  }, []);

  // Save agent preference to localStorage
  useEffect(() => {
    localStorage.setItem('aura-mode', currentAgent);
  }, [currentAgent]);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target)
      ) {
        setAccountMenuOpen(false);
      }

      if (
        agentMenuRef.current &&
        !agentMenuRef.current.contains(target)
      ) {
        setAgentMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSendMessage = useCallback(async () => {
    if (!input.trim()) return;

    // Check if guest user has reached limit
    if (!session?.user && promptCount >= PROMPT_LIMIT) {
      setIsLimited(true);
      return;
    }

    // Store message content before clearing input
    const userMessageContent = input;

    // Add user message
    const timestamp = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: userMessageContent,
      timestamp,
      userId: session?.user?.name || session?.user?.email || "Guest",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    const typingMessageId = `msg-${Date.now()}-typing`;
    const typingMessage: Message = {
      id: typingMessageId,
      role: "system",
      content: currentAgent === 'moon' ? "Moon is typing..." : "Chen is typing...",
      timestamp: new Date().toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, typingMessage]);

    // Update prompt count for guest users
    if (!session?.user) {
      const newCount = promptCount + 1;
      setPromptCount(newCount);
      localStorage.setItem(STORAGE_KEY, newCount.toString());

      // Check if this was the last prompt
      if (newCount >= PROMPT_LIMIT) {
        setIsLimited(true);
      }
    }

    const animateTyping = (messageId: string, fullText: string) => {
      let index = 0;
      const intervalId = window.setInterval(() => {
        index += 1;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === messageId
              ? { ...msg, content: fullText.slice(0, index) }
              : msg
          )
        );

        if (index >= fullText.length) {
          window.clearInterval(intervalId);
        }
      }, 24);
    };

    try {
      // Call the API endpoint with the current agent
      const response = await fetch("/api/chat/moon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessageContent,
          mode: currentAgent,
          conversationId: currentConversationId || undefined,
          history: !session?.user
            ? messages
                .filter((m) => !m.content.endsWith("typing..."))
                .map((m) => ({ role: m.role, content: m.content }))
            : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || response.statusText || "Chat API error");
      }

      const assistantText = (data.message || data.error || "").trim();
      const { text: cleanText, actionUrl } = parseMessageAction(assistantText);
      const finalText =
        cleanText ||
        "I couldn't generate a valid response. Please try asking again.";

      animateTyping(typingMessageId, finalText);

      // Auto speak the response (using Web Speech API)
      if (autoSpeak && cleanText) {
        try {
          speak(cleanText);
        } catch (err) {
          console.error('Auto-speak failed:', err);
        }
      }

      // Try opening the tab automatically
      if (actionUrl) {
        try {
          window.open(actionUrl, "_blank");
        } catch (err) {
          console.error("Popup blocker prevented automatic tab redirection:", err);
        }
      }

      // Save messages to database if user is authenticated
      if (session?.user && currentConversationId) {
        try {
          await fetch(`/api/conversations/${currentConversationId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              role: "user",
              content: userMessageContent,
            }),
          });

          await fetch(`/api/conversations/${currentConversationId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              role: "system",
              content: assistantText, // Save the raw text with the tag to preserve action button in history
            }),
          });
        } catch (error) {
          console.error("Failed to save messages to database:", error);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      const messageText =
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "I apologize, but I encountered an error processing your request. Please try again.";
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === typingMessageId
            ? { ...msg, content: messageText }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [input, promptCount, session, currentAgent, currentConversationId, autoSpeak, speak]);

  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={`min-h-screen flex theme-${currentAgent}`} style={{ background: "#131314" }}>
      {/* Sidebar for authenticated users */}
      {session?.user && (
        <div
          className={`fixed left-0 top-0 h-screen w-64 z-40 flex flex-col transition-transform md:translate-x-0 md:sticky md:top-0 md:flex-shrink-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          style={{
            background: "rgba(19,19,20,0.9)",
            borderRight: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          {/* Fixed top button — never scrolls */}
          <div className="p-4 pt-24 pb-2 flex-shrink-0 space-y-3">
            <div className="space-y-2">
              <label
                className="uppercase tracking-[0.18em] text-[10px]"
                style={{
                  color: "rgba(185,202,203,0.7)",
                  fontFamily: "JetBrains Mono",
                }}
              >
                Agent
              </label>
              <div
                ref={agentMenuRef}
                style={{
                  position: "relative",
                  display: "inline-flex",
                  width: "100%",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((open) => !open)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    border: `1px solid var(--panel-border)`,
                    borderRadius: "16px",
                    background: "rgba(10, 10, 12, 0.92)",
                    color: "var(--accent-text)",
                    fontFamily: "JetBrains Mono",
                    fontSize: "12px",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    padding: "12px 14px",
                    cursor: "pointer",
                    boxShadow: "0 0 20px var(--accent-glow)",
                  }}
                  className="transition-colors"
                >
                  <span style={{ color: currentAgent === 'moon' ? '#ffffff' : '#00ff95' }}>
                    {currentAgent === 'moon' ? 'Moon' : 'Chen'}
                  </span>
                  <span
                      style={{
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "18px",
                      color: "var(--accent-text)",
                    }}
                  >
                    expand_more
                  </span>
                </button>

                {agentMenuOpen && (
                  <div
                      style={{
                      position: "absolute",
                      top: "calc(100% + 8px)",
                      left: 0,
                      width: "100%",
                      background: "rgba(18, 18, 20, 0.96)",
                      border: `1px solid var(--panel-border)`,
                      borderRadius: "18px",
                      boxShadow: "0 20px 70px rgba(0, 0, 0, 0.35)",
                      overflow: "hidden",
                      zIndex: 50,
                    }}
                  >
                    {['moon', 'chen'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={async () => {
                          const selected = mode as 'moon' | 'chen';
                          setCurrentAgent(selected);
                          setAgentMenuOpen(false);

                          // Persist per-conversation mode if a conversation is active
                          if (currentConversationId && session?.user) {
                            try {
                              const resp = await fetch(`/api/conversations/${currentConversationId}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ mode: selected }),
                              });

                              if (resp.ok) {
                                // Optimistically update local conversations list
                                setConversations((prev) =>
                                  prev.map((c) => (c.id === currentConversationId ? { ...c, mode: selected } : c))
                                );
                              } else {
                                const data = await resp.json();
                                console.error('Failed to persist conversation mode:', data.error);
                              }
                            } catch (err) {
                              console.error('Failed to persist conversation mode:', err);
                            }
                          }
                        }}
                        style={{
                          width: "100%",
                          padding: "14px 16px",
                          textAlign: "left",
                          background: "transparent",
                          color: "var(--accent)",
                          fontFamily: "JetBrains Mono",
                          fontSize: "12px",
                          textTransform: "uppercase",
                          letterSpacing: "0.1em",
                          border: "none",
                          cursor: "pointer",
                        }}
                        className="transition-colors hover:bg-[var(--accent-glow)]"
                      >
                        {mode === 'moon' ? 'Moon' : 'Chen'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={createNewConversation}
              className="w-full px-4 py-2 rounded transition-colors"
              style={{
                color: "var(--accent-text)",
                background: "var(--accent-glow)",
                border: `1px solid var(--panel-border)`,
                fontFamily: "JetBrains Mono",
                fontSize: "12px",
              }}
            >
              + NEW {currentAgent === 'moon' ? 'CHAT (Moon)' : 'CHAT (Chen)'}
            </button>
          </div>

          {/* Scrollable conversation list — independent scroll */}
          <div className="overflow-y-auto px-4 pb-6 space-y-2 flex-1">
            <p
              style={{
                color: "rgba(185,202,203,0.6)",
                fontFamily: "JetBrains Mono",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: "8px",
              }}
            >
              Conversations
            </p>
            {isLoadingConversations ? (
              <p style={{ color: "rgba(185,202,203,0.5)", fontSize: "12px" }}>
                Loading...
              </p>
            ) : conversations.length === 0 ? (
              <p style={{ color: "rgba(185,202,203,0.5)", fontSize: "12px" }}>
                No conversations yet
              </p>
            ) : (
              conversations.map((conv) => (
                <div key={conv.id} className="relative w-full">
                  <div
                    className="flex items-center gap-2 w-full"
                    style={{
                      position: "relative",
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveConversationMenuId((prev) =>
                          prev === conv.id ? null : conv.id
                        );
                      }}
                      title="Conversation options"
                      style={{
                        width: "32px",
                        height: "32px",
                        flexShrink: 0,
                        border: "none",
                        borderRadius: "12px",
                        background: "rgba(255,255,255,0.03)",
                        color: "rgba(185,202,203,0.8)",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "Material Symbols Outlined",
                        fontSize: "20px",
                        padding: 0,
                      }}
                    >
                      more_vert
                    </button>

                    <button
                      type="button"
                      onClick={() => switchConversation(conv.id)}
                      className="w-full text-left px-3 py-2 rounded text-sm transition-colors"
                      style={{
                        color:
                          currentConversationId === conv.id
                            ? conv.mode === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)"
                            : "rgba(185,202,203,0.7)",
                        background:
                          currentConversationId === conv.id
                            ? "var(--accent-glow)"
                            : "transparent",
                        fontFamily: "Inter",
                        fontSize: "13px",
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        minWidth: 0,
                      }}
                    >
                      <span className="truncate" style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        {conv.title}
                      </span>
                      <span
                        style={{
                          fontFamily: "JetBrains Mono",
                          fontSize: "10px",
                          color: conv.mode === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                          opacity: currentConversationId === conv.id ? 1 : 0.5,
                          whiteSpace: "nowrap",
                          marginRight: "8px",
                          flexShrink: 0,
                        }}
                      >
                        {conv.mode === 'moon' ? 'M' : 'C'}
                      </span>
                    </button>
                  </div>

                  {activeConversationMenuId === conv.id && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 8px)",
                        left: "0",
                        width: "180px",
                        background: "rgba(18, 18, 20, 0.97)",
                        border: "1px solid var(--panel-border)",
                        borderRadius: "16px",
                        boxShadow: "0 14px 40px rgba(0, 0, 0, 0.35)",
                        zIndex: 30,
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => openRenameDialog(conv.id, conv.title)}
                        className="w-full text-left px-4 py-3 transition-colors"
                        style={{
                          background: "transparent",
                          color: "var(--accent-text)",
                          fontFamily: "JetBrains Mono",
                          fontSize: "12px",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(conv.id)}
                        className="w-full text-left px-4 py-3 transition-colors"
                        style={{
                          background: "transparent",
                          color: "#ff6b6b",
                          fontFamily: "JetBrains Mono",
                          fontSize: "12px",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {renameConversationId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setRenameConversationId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(450px,100%)",
              background: "rgba(20, 20, 22, 0.98)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "20px",
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
              padding: "24px",
              color: "#f8fafc",
            }}
          >
            <h2
              style={{
                margin: 0,
                marginBottom: "18px",
                fontFamily: "Inter",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              Rename chat
            </h2>
            <label
              style={{
                display: "block",
                marginBottom: "10px",
                fontFamily: "JetBrains Mono",
                fontSize: "12px",
                color: "rgba(226,232,240,0.7)",
              }}
            >
              Chat title
            </label>
            <input
              type="text"
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "14px 16px",
                borderRadius: "14px",
                border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.05)",
                color: "#f8fafc",
                fontFamily: "Inter",
                fontSize: "14px",
                outline: "none",
              }}
            />
            <div
              style={{
                marginTop: "22px",
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                onClick={() => setRenameConversationId(null)}
                style={{
                  padding: "10px 18px",
                  borderRadius: "12px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "transparent",
                  color: "rgba(225,232,237,0.85)",
                  fontFamily: "JetBrains Mono",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRenameConversation}
                style={{
                  padding: "10px 18px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#ffffff",
                  color: "#000000",
                  fontFamily: "JetBrains Mono",
                  cursor: "pointer",
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col">
        {/* TopNavBar */}
        <nav
          className="w-full top-0 sticky bg-surface/70 backdrop-blur-3xl border-b border-white/10 shadow-[0_0_20px_var(--accent-glow)] z-50"
          style={{
            background: "rgba(19,19,20,0.7)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid var(--panel-border)",
            boxShadow: "0 0 20px var(--accent-glow)",
          }}
        >
          <div className="flex justify-between items-center px-6 md:px-16 h-20 w-full max-w-none">
            <div className="flex items-center gap-6 md:gap-12">
              {session?.user && (
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="md:hidden"
                  style={{
                    fontFamily: "Material Symbols Outlined",
                    fontSize: "24px",
                    color: "rgba(185,202,203,0.8)",
                  }}
                >
                  menu
                </button>
              )}
                <span
                className="text-headline-lg drop-shadow-[0_0_10px_var(--accent-glow)] cursor-default"
                style={{
                  fontSize: "28px",
                  fontFamily: "Inter",
                  fontWeight: "800",
                  color: "var(--accent)",
                }}
              >
                AURA
              </span>
            </div>
            <div className="flex items-center gap-6">
              {session?.user ? (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleVoiceButtonClick}
                    style={{
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "24px",
                      color: ("speechSynthesis" in window && window.speechSynthesis?.speaking) ? "var(--accent)" : "rgba(185,202,203,0.8)",
                    }}
                    className="hover:bg-primary-fixed-dim/10 p-2 rounded transition-all cursor-pointer"
                  >
                    {("speechSynthesis" in window && window.speechSynthesis?.speaking) ? "volume_up" : "sensors"}
                  </button>
                  <div ref={accountMenuRef} style={{ position: "relative" }}>
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((open) => !open)}
                      aria-label="Account menu"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "8px 12px",
                        borderRadius: "12px",
                        border: "1px solid var(--panel-border)",
                        background: "transparent",
                        cursor: "pointer",
                        transition: "all 0.2s",
                      }}
                      className="hover:bg-white/5"
                    >
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          padding: 0,
                          borderRadius: "50%",
                          overflow: "hidden",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          border: "2px solid var(--panel-border)",
                          background: "transparent",
                          flexShrink: 0,
                        }}
                      >
                        {session.user.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={session.user.image} alt={session.user.name || "User"} style={{ width: 36, height: 36, objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "JetBrains Mono", color: "var(--accent)", fontWeight: 700 }}>
                            {session.user.name ? session.user.name.charAt(0).toUpperCase() : (session.user.email ?? "").charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", minWidth: "100px" }}>
                        <span style={{ fontFamily: "JetBrains Mono", fontSize: "12px", color: "var(--accent)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          {session.user.name || session.user.email?.split("@")[0]}
                        </span>
                        <span
                          style={{
                            fontFamily: "Material Symbols Outlined",
                            fontSize: "14px",
                            color: "var(--accent)",
                            marginTop: "-2px",
                          }}
                        >
                          expand_more
                        </span>
                      </div>
                    </button>

                    {accountMenuOpen && (
                      <div
                        style={{
                          position: "absolute",
                          right: 0,
                          top: "calc(100% + 10px)",
                          background: "rgba(18, 18, 20, 0.95)",
                          border: "1px solid var(--panel-border)",
                          borderRadius: "16px",
                          boxShadow: "0 20px 80px rgba(0, 0, 0, 0.35)",
                          overflow: "hidden",
                          minWidth: "180px",
                          zIndex: 60,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            router.push("/auth/settings");
                          }}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: "12px 16px",
                            background: "transparent",
                            color: "#e5e2e3",
                            fontFamily: "JetBrains Mono",
                            fontSize: "12px",
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            border: "none",
                            cursor: "pointer",
                          }}
                          className="hover:bg-[var(--accent-glow)] transition-colors"
                        >
                          Settings
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            signOut({ callbackUrl: "/auth/register" });
                          }}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: "12px 16px",
                            background: "transparent",
                            color: "#e5e2e3",
                            fontFamily: "JetBrains Mono",
                            fontSize: "12px",
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            border: "none",
                            cursor: "pointer",
                          }}
                          className="hover:bg-[var(--accent-glow)] transition-colors"
                        >
                          Logout
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => router.push("/auth/login")}
                  style={{
                    background: "var(--accent)",
                    color: "#00363a",
                    fontFamily: "JetBrains Mono",
                    fontSize: "12px",
                    fontWeight: "700",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    boxShadow: "0 0 15px var(--accent-glow)",
                  }}
                  className="px-6 py-2 rounded-sm hover:shadow-[0_0_20px_var(--accent-glow)] active:scale-95 transition-all duration-300"
                >
                  Initialize
                </button>
              )}
            </div>
          </div>
        </nav>

        <main className="relative flex-1 w-full overflow-hidden flex flex-col items-center pt-8">
          {/* Neural Core Background */}
          <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center">
            <div
              className="neural-core-glow w-[800px] h-[800px] absolute opacity-40"
              style={{
                background:
                  "radial-gradient(circle at center, var(--accent-glow) 0%, transparent 70%)",
              }}
            ></div>
            <div className="w-full h-full opacity-10 mix-blend-screen overflow-hidden">
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] border-[0.5px] border-primary-fixed-dim rounded-full animate-[spin_60s_linear_infinite]"
                style={{ borderColor: "var(--accent)" }}
              ></div>
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] h-[90%] border-[0.5px] border-primary-fixed-dim opacity-50 rounded-full animate-[spin_45s_linear_infinite_reverse]"
                style={{ borderColor: "var(--accent)" }}
              ></div>
            </div>
          </div>

          {/* ── FIX 1: Agent Persona Card — changed px-16 → px-8 md:px-16 ── */}
          <section className="z-10 w-full max-w-5xl px-8 md:px-16 mb-8">
            <div
              className="glass-panel aura-glow rounded-[32px] overflow-hidden grid lg:grid-cols-[1.45fr_1fr] gap-6 transition-all duration-500"
              style={{
                background: "rgba(18, 18, 20, 0.78)",
                backdropFilter: "blur(28px)",
                border: `1px solid var(--panel-border)`,
              }}
            >
              <div className="relative h-72 min-h-[280px] overflow-hidden">
                {currentAgent === 'moon' ? (
                  <img
                    src="/moon.gif.gif"
                    alt="Moon agent"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="/chen.gif.png"
                    alt="Chen agent"
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              </div>
              <div className="p-8 md:p-10 flex flex-col justify-center gap-6">
                <span
                  style={{
                    fontFamily: "JetBrains Mono",
                    fontSize: "11px",
                    color: currentAgent === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                    textTransform: "uppercase",
                    letterSpacing: "0.24em",
                  }}
                >
                  System Mode: {currentAgent === 'moon' ? 'Moon 4.0' : 'Chen'}
                </span>
                <h1
                  style={{
                    fontFamily: "Inter",
                    fontSize: "3rem",
                    fontWeight: "700",
                    color: currentAgent === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                    lineHeight: "1.05",
                  }}
                >
                  {currentAgent === 'moon' ? 'Moon Online' : 'Chen Online'}
                </h1>
                <div className="mt-5 flex items-center gap-3">
                  <span
                    style={{
                      width: "12px",
                      height: "12px",
                      borderRadius: "9999px",
                      background: currentAgent === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                      boxShadow: "0 0 18px var(--accent-glow)",
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "JetBrains Mono",
                      fontSize: "13px",
                      color: "rgba(185,202,203,0.88)",
                      textTransform: "uppercase",
                      letterSpacing: "0.18em",
                    }}
                  >
                    Online • Systems nominal
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Chat Workspace */}
          <section className="z-10 w-full flex-1 flex flex-col space-y-6 pb-40 overflow-y-auto">
            <div className="w-full max-w-5xl mx-auto px-8 md:px-16 flex-1 flex flex-col space-y-6">
              {messages.map((message) => (
                <div key={message.id} className="w-full flex flex-col gap-2">
                  <div className={`flex items-center gap-3 px-2 ${message.role === "user" ? "justify-end" : ""}`}>
                    {message.role === "system" ? (
                      <>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono",
                            fontSize: "10px",
                            color: currentAgent === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                            opacity: "0.7",
                          }}
                        >
                          {currentAgent === 'moon' ? 'Moon' : 'Chen'}
                        </span>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono",
                            fontSize: "10px",
                            color: "rgba(185,202,203,0.6)",
                          }}
                        >
                          {message.timestamp}
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono",
                            fontSize: "10px",
                            color: "rgba(185,202,203,0.6)",
                          }}
                        >
                          {message.timestamp}
                        </span>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono",
                            fontSize: "10px",
                            color: "rgba(185,202,203,0.6)",
                            opacity: "0.7",
                          }}
                        >
                          {message.userId}
                        </span>
                      </>
                    )}
                  </div>

                  <div className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className="max-w-[60%] w-auto"
                      style={{
                        background:
                          message.role === "system"
                            ? "rgba(18, 18, 20, 0.7)"
                            : "var(--accent-glow)",
                        backdropFilter: "blur(20px)",
                        padding: "24px",
                        borderRadius: "12px",
                        borderTop: `1px solid var(--panel-border)`,
                        borderRight: `1px solid var(--panel-border)`,
                        borderBottom: `1px solid var(--panel-border)`,
                        borderLeft:
                          message.role === "system"
                            ? `4px solid var(--accent)`
                            : `1px solid var(--panel-border)`,
                        borderTopLeftRadius: message.role === "system" ? "0" : "12px",
                        borderTopRightRadius: message.role === "user" ? "0" : "12px",
                      }}
                    >
                      {(() => {
                        const parsed = parseMessageAction(message.content);
                        return (
                          <>
                            {message.role === "system" ? (
                              <div
                                style={{
                                  fontFamily: "Inter",
                                  fontSize: "16px",
                                  color: "#e5e2e3",
                                }}
                              >
                                {formatMessage(parsed.text)}
                              </div>
                            ) : (
                              <p
                                style={{
                                  fontFamily: "Inter",
                                  fontSize: "16px",
                                  color: currentAgent === 'moon' ? "var(--accent-moon)" : "var(--accent-chen)",
                                }}
                              >
                                {parsed.text}
                              </p>
                            )}

                            {parsed.actionUrl && (
                              <div className="mt-4 flex justify-start">
                                <a
                                  href={parsed.actionUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    padding: "8px 16px",
                                    borderRadius: "8px",
                                    border: "1px solid var(--accent)",
                                    background: "var(--accent-glow)",
                                    color: "var(--accent-text)",
                                    fontFamily: "JetBrains Mono",
                                    fontSize: "12px",
                                    textDecoration: "none",
                                    fontWeight: "600",
                                    boxShadow: "0 0 15px var(--accent-glow)",
                                    transition: "all 0.2s",
                                  }}
                                  className="hover:shadow-[0_0_25px_var(--accent-glow)] hover:brightness-110 active:scale-95 transition-all"
                                >
                                  <span
                                    className="material-symbols-outlined"
                                    style={{ fontSize: "16px", verticalAlign: "middle" }}
                                  >
                                    open_in_new
                                  </span>
                                  <span>
                                    {parsed.actionUrl.toLowerCase().includes("youtube")
                                      ? "OPEN YOUTUBE"
                                      : parsed.actionUrl.toLowerCase().includes("google")
                                      ? "OPEN GOOGLE SEARCH"
                                      : "GO TO LINK"}
                                  </span>
                                </a>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </section>

          {/* Authentication Wall - Shows after 5 prompts for guests */}
          {isLimited && !session?.user && (
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-40"
              style={{
                background: "rgba(0, 0, 0, 0.8)",
                backdropFilter: "blur(8px)",
              }}
            >
              <div
                className="glass-panel rounded-xl p-12 max-w-md w-full mx-4 text-center"
                style={{
                  background: "rgba(18, 18, 20, 0.9)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid var(--panel-border)",
                  boxShadow: "0 0 30px var(--accent-glow)",
                  }}
              >
                <div className="mb-2">
                  <span
                    style={{
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "48px",
                      color: "var(--accent)",
                    }}
                  >
                    lock
                  </span>
                </div>
                <h2
                  style={{
                    fontFamily: "Inter",
                    fontSize: "28px",
                    fontWeight: "600",
                    color: "#e5e2e3",
                    marginBottom: "12px",
                  }}
                >
                  Prompt Limit Reached
                </h2>
                <p
                  style={{
                    fontFamily: "Inter",
                    fontSize: "14px",
                    color: "rgba(185,202,203,0.8)",
                    marginBottom: "24px",
                  }}
                >
                  You've used all {PROMPT_LIMIT} available prompts. Sign in or create an account to continue using Moon.
                 </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => router.push("/auth/login")}
                    style={{
                      background: "var(--accent)",
                      color: "#00363a",
                      fontFamily: "JetBrains Mono",
                      fontSize: "12px",
                      fontWeight: "700",
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                      padding: "12px 24px",
                      borderRadius: "4px",
                      border: "none",
                      cursor: "pointer",
                    }}
                    className="hover:shadow-[0_0_20px_var(--accent-glow)] active:scale-95 transition-all"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => router.push("/auth/register")}
                    style={{
                      background: "transparent",
                      fontFamily: "JetBrains Mono",
                      fontSize: "12px",
                      fontWeight: "700",
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                      padding: "12px 24px",
                      borderRadius: "4px",
                      border: "1px solid var(--panel-border)",
                      cursor: "pointer",
                    }}
                    className="hover:bg-primary-fixed-dim/10 active:scale-95 transition-all"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ── FIX 2: Command Input Area — left-0 md:left-64 when sidebar is present ── */}
        {!isLimited || session?.user ? (
          <div
            className={`fixed bottom-0 right-0 pb-6 z-50 transition-all duration-300 ${session?.user ? 'left-0 md:left-64' : 'left-0'}`}
            style={{
              background:
                "linear-gradient(to top, rgba(19, 19, 19, 1) 60%, rgba(19, 19, 20, 0.0))",
            }}
          >
            <div className="max-w-5xl mx-auto w-full px-8 md:px-16">
              <div
                className="flex items-center gap-3 px-4 py-2.5"
                style={{
                  background: "rgba(22, 22, 24, 0.85)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid var(--panel-border)",
                  borderRadius: "14px",
                  boxShadow: "0 0 24px var(--accent-glow), 0 4px 24px rgba(0,0,0,0.4)",
                }}
              >
                {/* Terminal icon */}
                <span
                  style={{
                    fontFamily: "Material Symbols Outlined",
                    fontSize: "18px",
                    color: "var(--accent-strong)",
                    flexShrink: 0,
                    lineHeight: 1,
                  }}
                >
                  terminal
                </span>

                {/* Input */}
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  placeholder={`Communicate with ${currentAgent === 'moon' ? 'Moon' : 'Chen'}...`}
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    color: "#e5e2e3",
                    fontFamily: "Inter",
                    fontSize: "15px",
                    outline: "none",
                    padding: "6px 4px",
                  }}
                  className="placeholder:text-[rgba(185,202,203,0.3)] placeholder:text-sm disabled:opacity-50"
                />

                {/* Action buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  {isListening && (
                    <button
                      type="button"
                      onClick={cancelListening}
                      title="Cancel listening"
                      style={{
                        padding: "12px",
                        color: "#ff5c8a",
                        background: "rgba(255, 92, 138, 0.1)",
                        border: "1px solid rgba(255, 92, 138, 0.3)",
                        cursor: "pointer",
                        fontFamily: "Material Symbols Outlined",
                        fontSize: "24px",
                        borderRadius: "50%",
                        transition: "all 0.3s",
                      }}
                      className="hover:bg-red-500/10 hover:text-red-400 active:scale-95"
                    >
                      cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    disabled={speechRecognitionSupported === false}
                    title={
                      speechRecognitionSupported === false
                        ? "Speech recognition is not supported in this browser"
                        : isListening
                        ? "Stop listening"
                        : "Start listening"
                    }
                    style={{
                      padding: "12px",
                      color: speechRecognitionSupported === false ? "rgba(185,202,203,0.25)" : isListening ? "var(--accent)" : "rgba(185,202,203,0.6)",
                      background: isListening ? "var(--accent-glow)" : "transparent",
                      border: isListening ? "1px solid var(--accent-strong)" : "none",
                      cursor: speechRecognitionSupported === false ? "not-allowed" : "pointer",
                      opacity: speechRecognitionSupported === false ? 0.65 : 1,
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "24px",
                      borderRadius: "50%",
                      transition: "all 0.3s",
                      boxShadow: isListening ? "0 0 12px var(--accent-glow), inset 0 0 12px var(--accent-glow)" : "none",
                      animation: isListening ? "pulse 1.5s ease-in-out infinite" : "none",
                    }}
                    className="hover:bg-primary-fixed-dim/10 hover:text-primary-fixed-dim"
                  >
                    {isListening ? "stop_circle" : "mic"}
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: "7px",
                      color: "rgba(185,202,203,0.45)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "20px",
                      lineHeight: 1,
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "var(--accent)";
                      e.currentTarget.style.background = "var(--accent-glow)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "rgba(185,202,203,0.45)";
                      e.currentTarget.style.background = "transparent";
                    }}
                    className="transition-colors"
                  >
                    attach_file
                  </button>

                  {/* Divider */}
                  <div style={{ width: "1px", height: "22px", background: "var(--accent-strong)", margin: "0 4px" }} />

                  {/* Send button */}
                  <button
                    onClick={handleSendMessage}
                    disabled={isLoading || !input.trim()}
                    style={{
                      background: input.trim() && !isLoading ? "var(--accent)" : "var(--accent-glow)",
                      color: input.trim() && !isLoading ? "var(--accent-text)" : "var(--accent-strong)",
                      padding: "8px 14px",
                      borderRadius: "9px",
                      border: "none",
                      cursor: isLoading ? "wait" : input.trim() ? "pointer" : "default",
                      fontFamily: "Material Symbols Outlined",
                      fontSize: "18px",
                      lineHeight: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.2s ease",
                      boxShadow: input.trim() && !isLoading ? "0 0 12px var(--accent-glow)" : "none",
                    }}
                    className="hover:scale-105 active:scale-95 disabled:hover:scale-100"
                  >
                    {isLoading ? "hourglass_empty" : "arrow_upward"}
                  </button>
                </div>
              </div>

              <div className="mt-2 flex flex-col gap-2">
                {(isListening || speechRecognitionMessage || speechRecognitionError || speechRecognitionSupported === false) && (
                  <div
                    className="rounded-xl px-3 py-2 text-sm"
                    style={{
                      fontFamily: "JetBrains Mono",
                      color: isListening ? "var(--accent)" : speechRecognitionError ? "#f8c8d4" : "#d1d5db",
                      background: isListening ? "var(--accent-glow)" : speechRecognitionError ? "rgba(255, 92, 138, 0.12)" : "rgba(255,255,255,0.04)",
                      border: isListening ? "1px solid var(--accent-strong)" : speechRecognitionError ? "1px solid rgba(255,92,138,0.3)" : "1px solid rgba(185,202,203,0.1)",
                    }}
                  >
                    {speechRecognitionError || speechRecognitionMessage || "Click the microphone to start speaking."}
                  </div>
                )}

                {speechRecognitionTranscript && !isListening && !speechRecognitionError && (
                  <div
                    className="rounded-xl px-3 py-2 text-sm"
                    style={{
                      fontFamily: "JetBrains Mono",
                      color: "rgba(185,202,203,0.8)",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(185,202,203,0.1)",
                    }}
                  >
                    Transcript: {speechRecognitionTranscript}
                  </div>
                )}
              </div>

              {/* Prompt count for guests */}
              {!session?.user && (
                <div
                  className="text-center mt-2.5"
                  style={{
                    fontFamily: "JetBrains Mono",
                    fontSize: "10px",
                    color: "rgba(185,202,203,0.35)",
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                  }}
                >
                  Guest Mode · {promptCount}/{PROMPT_LIMIT} prompts used
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Footer */}
        <footer
          className="w-full py-4 bg-surface-container-lowest border-t border-white/5 opacity-80 hover:opacity-100 transition-opacity"
          style={{
            background: "rgba(14, 14, 15, 0.8)",
            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
          }}
        >
          <div className="flex flex-col md:flex-row justify-between items-center px-16 gap-4">
            <span
              style={{
                fontFamily: "JetBrains Mono",
                fontSize: "11px",
                color: "var(--accent-strong)",
                textTransform: "uppercase",
              }}
            >
              AURA SYSTEMS ONLINE
            </span>
            <div className="flex gap-8">
              <a
                href="#"
                style={{
                  fontFamily: "JetBrains Mono",
                  fontSize: "11px",
                  color: "rgba(185,202,203,0.6)",
                  textTransform: "uppercase",
                }}
                className="hover:text-primary-fixed-dim transition-colors"
              >
                Protocol
              </a>
              <a
                href="#"
                style={{
                  fontFamily: "JetBrains Mono",
                  fontSize: "11px",
                  color: "rgba(185,202,203,0.6)",
                  textTransform: "uppercase",
                }}
                className="hover:text-primary-fixed-dim transition-colors"
              >
                Latency
              </a>
              <a
                href="#"
                style={{
                  fontFamily: "JetBrains Mono",
                  fontSize: "11px",
                  color: "rgba(185,202,203,0.6)",
                  textTransform: "uppercase",
                }}
                className="hover:text-primary-fixed-dim transition-colors"
              >
                Sync
              </a>
              <a
                href="#"
                style={{
                  fontFamily: "JetBrains Mono",
                  fontSize: "11px",
                  color: "rgba(185,202,203,0.6)",
                  textTransform: "uppercase",
                }}
                className="hover:text-primary-fixed-dim transition-colors"
              >
                Manual
              </a>
            </div>
            <p
              style={{
                fontFamily: "JetBrains Mono",
                fontSize: "11px",
                color: "rgba(185,202,203,0.6)",
                textTransform: "uppercase",
              }}
            >
              © 2026 AURA SYSTEMS ONLINE. ALL RIGHTS RESERVED.
            </p>
          </div>
        </footer>

        <style jsx>{`
          @keyframes pulse {
            0%,
            100% {
              opacity: 1;
              transform: scale(1);
            }
            50% {
              opacity: 0.5;
              transform: scale(0.9);
            }
          }

          .agent-select {
            color: #e5e2e3;
            background: transparent;
          }

          .agent-select:focus {
            outline: none;
            border-color: var(--accent-strong);
          }

          .agent-select::-ms-expand {
            display: none;
          }

          .agent-select option {
            color: #e5e2e3;
            background: #0d0d10;
          }
        `}</style>
      </div>

      {showDeleteModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100]"
          style={{
            background: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "#2a2b2d",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "400px",
              width: "100%",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.5)",
              border: "1px solid rgba(255, 255, 255, 0.05)",
            }}
            className="mx-4"
          >
            <h3
              style={{
                fontFamily: "Inter",
                fontSize: "20px",
                fontWeight: "600",
                color: "#ffffff",
                marginBottom: "8px",
              }}
            >
              Delete chat
            </h3>
            <p
              style={{
                fontFamily: "Inter",
                fontSize: "14px",
                color: "rgba(255, 255, 255, 0.7)",
                marginBottom: "24px",
              }}
            >
              Are you sure you want to delete this chat?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setConversationToDelete(null);
                }}
                style={{
                  background: "#404143",
                  color: "#ffffff",
                  fontFamily: "Inter",
                  fontSize: "14px",
                  fontWeight: "600",
                  padding: "10px 18px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                }}
                className="hover:bg-[#4d4e50] active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (conversationToDelete) {
                    await handleDeleteConversation(conversationToDelete);
                  }
                  setShowDeleteModal(false);
                  setConversationToDelete(null);
                }}
                style={{
                  background: "#d9383a",
                  color: "#ffffff",
                  fontFamily: "Inter",
                  fontSize: "14px",
                  fontWeight: "600",
                  padding: "10px 18px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                }}
                className="hover:bg-[#e64c4e] active:scale-95 transition-all"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}