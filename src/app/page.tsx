'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Briefcase, User, MessageSquare, FileText, Send, Search, MapPin, IndianRupee, Clock, Star, Plus, Loader2, Bell, Upload, CheckCircle, XCircle, Package, CreditCard } from 'lucide-react';

interface Job {
  id: string;
  title: string;
  description: string;
  skills: string[];
  location?: string;
  budget: number;
  duration: string;
  jobType: string;
  status: string;
  createdAt: string;
}

interface Match {
  id: string;
  jobId: string;
  jobTitle: string;
  freelancerName: string;
  freelancerSkills: string[];
  matchScore: number;
  budget: number;
  status: string;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  read: boolean;
  createdAt: string;
}

interface Conversation {
  id: string;
  participantName: string;
  lastMessage: string;
  unreadCount: number;
  messages: Message[];
}

export default function FreelancePlatform() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [signInOpen, setSignInOpen] = useState(false);
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [showNotification, setShowNotification] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null);
  const [deliveryDesc, setDeliveryDesc] = useState('');
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [selectedFreelancerProfile, setSelectedFreelancerProfile] = useState<any>(null);
  const [showFreelancerModal, setShowFreelancerModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const deliveryFileRef = useRef<HTMLInputElement>(null);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: '',
    skills: '',
    bio: '',
    experience: '0',
    rate: '0',
    education: ''
  });

  // Load user from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
      try {
        const userData = JSON.parse(user);
        setCurrentUser(userData);

        // If freelancer, load their profile
        if (userData.role === 'FREELANCER') {
          loadFreelancerProfile(token);
        }
      } catch (e) {
        console.error('Failed to load user from localStorage:', e);
      }
    }
  }, []);

  // Sign Up Handler
  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          password: formData.get('password'),
          role: formData.get('role') || 'FREELANCER'
        })
      });

      const data = await response.json();
      if (response.ok) {
        const userData = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role
        };
        setCurrentUser(userData);
        // Store in localStorage for persistence
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(userData));

        setProfileForm(prev => ({ ...prev, name: data.user.name }));

        setSignUpOpen(false);
        (e.target as HTMLFormElement).reset();
        alert('✅ Account created successfully!');
      } else {
        alert('❌ Error: ' + (data.error || 'Sign up failed'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Sign up failed'));
    } finally {
      setLoading(false);
    }
  };

  // Load freelancer profile
  const loadFreelancerProfile = async (token: string) => {
    try {
      const response = await fetch('/api/freelancers', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const freelancer = data.freelancer;

        if (freelancer) {
          const skills = JSON.parse(freelancer.skills || '[]');
          const education = freelancer.education ? JSON.parse(freelancer.education) : [];

          setProfileForm(prev => ({
            ...prev,
            name: freelancer.user?.name || '',
            skills: Array.isArray(skills) ? skills.join(', ') : '',
            bio: freelancer.bio || '',
            experience: String(freelancer.experienceYears || 0),
            rate: String(freelancer.hourlyRate || 0),
            education: Array.isArray(education) ? JSON.stringify(education) : ''
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  // Load all jobs
  const loadJobs = async () => {
    try {
      const response = await fetch('/api/jobs');
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (err) {
      console.error('Failed to load jobs:', err);
    }
  };

  // Load matches for current user
  const loadMatches = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch('/api/matches', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const newMatches = data.matches || [];
        setMatches(newMatches);

        // Populate conversations from mutually accepted matches
        if (currentUser) {
          const activeConversations = newMatches
            .filter((m: any) => m.status === 'MUTUALLY_ACCEPTED')
            .map((m: any) => ({
              id: m.id,
              participantName: currentUser.role === 'EMPLOYER'
                ? (m.freelancer?.user?.name || 'Freelancer')
                : (m.job?.employer?.name || 'Employer'), // You might need to include employer in match query
              lastMessage: 'Start chatting!',
              unreadCount: 0,
              messages: []
            }));
          setConversations(activeConversations);
        }

        const previousCount = matches.length;
        // Show notification if new matches found
        if (newMatches.length > previousCount) {
          const newCount = newMatches.length - previousCount;
          setNotificationMessage(`🎉 Found ${newCount} new job match${newCount > 1 ? 'es' : ''}! Check the Matches tab.`);
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 5000);
        }
      }
    } catch (err) {
      console.error('Failed to load matches:', err);
    }
  };

  // Sign In Handler
  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.get('email'),
          password: formData.get('password')
        })
      });

      const data = await response.json();
      if (response.ok) {
        const userData = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role
        };
        setCurrentUser(userData);
        // Store in localStorage for persistence
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(userData));

        // Load profile if freelancer
        if (userData.role === 'FREELANCER') {
          loadFreelancerProfile(data.token);
        }

        setSignInOpen(false);
        (e.target as HTMLFormElement).reset();
        alert('✅ Signed in successfully!');
      } else {
        alert('❌ Error: ' + (data.error || 'Sign in failed'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Sign in failed'));
    } finally {
      setLoading(false);
    }
  };

  // Resume Upload Handler
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) {
      alert('❌ Please sign in first');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      if (!token) {
        alert('❌ Not authenticated');
        return;
      }

      const response = await fetch('/api/resumes', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (response.ok) {
        // Auto-fill profile with extracted data
        const extractedData = data.extractedData;
        setProfileForm(prev => ({
          ...prev,
          skills: extractedData.skills.join(', '),
          experience: String(extractedData.experienceYears || 0),
          education: extractedData.education ? JSON.stringify(extractedData.education) : prev.education
        }));

        alert('✅ Resume uploaded successfully!\n✨ Profile auto-filled with extracted data.\nDon\'t forget to click "Save Profile"!');

        // Auto-save profile after 1 second
        setTimeout(() => {
          handleSaveProfile(token, extractedData.skills, extractedData.experienceYears);
        }, 1000);
      } else {
        alert('❌ Error: ' + (data.error || 'Upload failed'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Upload failed'));
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Save Profile Handler
  const handleSaveProfile = async (token?: string, autoSkills?: string[], autoExp?: number, autoName?: string) => {
    const authToken = token || localStorage.getItem('token');
    if (!authToken) {
      alert('❌ Please sign in first');
      return;
    }

    setProfileLoading(true);
    try {
      // Use auto-filled data if provided, otherwise use form data
      const skills = autoSkills || profileForm.skills.split(',').map(s => s.trim()).filter(s => s);
      const experienceYears = autoExp !== undefined ? autoExp : parseInt(profileForm.experience);
      const name = autoName || profileForm.name;

      const response = await fetch('/api/freelancers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          skills,
          experienceYears,
          bio: profileForm.bio,
          hourlyRate: profileForm.rate ? parseInt(profileForm.rate) : 0,
          education: profileForm.education ? JSON.parse(profileForm.education) : []
        })
      });

      if (response.ok) {
        alert('✅ Profile saved successfully!');
        loadMatches(); // Reload matches after profile update
      } else {
        const error = await response.json();
        alert('❌ Error: ' + (error.error || 'Failed to save profile'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Failed to save profile'));
    } finally {
      setProfileLoading(false);
    }
  };

  // Accept/Decline Match Handler
  const handleMatchAction = async (matchId: string, action: 'ACCEPTED_BY_FREELANCER' | 'ACCEPTED_BY_EMPLOYER' | 'REJECTED') => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('❌ Not authenticated');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/matches/${matchId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: action })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`✅ ${data.message || 'Match updated!'}`);
        loadMatches();
        loadNotifications();
      } else {
        const error = await response.json();
        alert('❌ Error: ' + (error.error || 'Failed to update match'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Failed to update match'));
    } finally {
      setLoading(false);
    }
  };

  // View Freelancer Profile Handler
  const handleViewFreelancerProfile = (freelancer: any) => {
    setSelectedFreelancerProfile(freelancer);
    setShowFreelancerModal(true);
  };

  // State for jobs and matches from API
  const [jobs, setJobs] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [newMessage, setNewMessage] = useState('');

  // Load deliveries for current user
  const loadDeliveries = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await fetch('/api/deliveries', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDeliveries(data.deliveries || []);
      }
    } catch (err) {
      console.error('Failed to load deliveries:', err);
    }
  };

  // Load payments for current user
  const loadPayments = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await fetch('/api/payments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setPayments(data.payments || []);
      }
    } catch (err) {
      console.error('Failed to load payments:', err);
    }
  };

  // Employer reviews a delivery (approve/reject/revision)
  const handleReviewDelivery = async (deliveryId: string, status: string, feedback: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/deliveries/${deliveryId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status, feedback })
      });
      if (response.ok) {
        alert(`✅ Delivery ${status.toLowerCase()} successfully!`);
        setReviewFeedback('');
        loadDeliveries();
        loadPayments();
        loadNotifications();
      } else {
        const data = await response.json();
        alert('❌ ' + (data.error || 'Review failed'));
      }
    } catch (err) {
      alert('❌ Failed to review delivery');
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const handleMarkNotificationRead = async (notificationId: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notificationIds: [notificationId] })
      });
      loadNotifications();
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  // Load jobs, matches, conversations, deliveries, and notifications on mount
  useEffect(() => {
    loadJobs();
    if (currentUser) {
      loadMatches();
      loadNotifications();
      loadDeliveries();
      loadPayments();
    }
  }, [currentUser]);

  // Poll notifications every 30s
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Load conversations from mutually accepted matches
  useEffect(() => {
    if (!currentUser || matches.length === 0) return;
    const mutualMatches = matches.filter((m: any) => m.status === 'MUTUALLY_ACCEPTED');
    const convs: Conversation[] = mutualMatches.map((m: any) => {
      const otherName = currentUser.role === 'EMPLOYER'
        ? m.freelancer?.user?.name || 'Freelancer'
        : m.job?.employer?.name || 'Employer';
      return {
        id: m.id,
        participantName: otherName,
        lastMessage: 'Chat enabled',
        unreadCount: 0,
        messages: []
      };
    });
    setConversations(convs);
  }, [matches, currentUser]);

  const loadNotifications = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const loadConversationMessages = async (matchId: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await fetch(`/api/messages?matchId=${matchId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        const msgs = (data.messages || []).map((m: any) => ({
          id: m.id,
          content: m.content,
          senderId: m.senderId,
          senderName: m.sender?.name || 'Unknown',
          read: m.read,
          createdAt: m.createdAt
        }));
        setConversations(prev => prev.map(c =>
          c.id === matchId ? { ...c, messages: msgs } : c
        ));
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const handlePostJob = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !currentUser) {
      alert('❌ Please sign in as an employer to post jobs');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          skills: (formData.get('skills') as string).split(',').map(s => s.trim()),
          location: formData.get('location'),
          budget: parseInt(formData.get('budget') as string),
          duration: formData.get('duration'),
          jobType: formData.get('jobType')
        })
      });
      const data = await response.json();
      if (response.ok) {
        alert('✅ Job posted successfully! Matching freelancers...');
        (e.target as HTMLFormElement).reset();
        loadJobs();
      } else {
        alert('❌ Error: ' + (data.error || 'Failed to post job'));
      }
    } catch (err) {
      alert('❌ Error: ' + (err instanceof Error ? err.message : 'Failed to post job'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !currentUser) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    const match = matches.find((m: any) => m.id === selectedConversation);
    if (!match) return;

    const receiverId = currentUser.role === 'EMPLOYER'
      ? match.freelancer?.user?.id || match.freelancer?.userId
      : match.job?.employer?.id || match.employerId;

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          matchId: selectedConversation,
          content: newMessage,
          receiverId
        })
      });
      if (response.ok) {
        setNewMessage('');
        loadConversationMessages(selectedConversation);
      } else {
        const data = await response.json();
        alert('❌ ' + (data.error || 'Failed to send message'));
      }
    } catch (err) {
      alert('❌ Failed to send message');
    }
  };

  const handleDeliverProject = async (matchId: string) => {
    if (!deliveryFile) { alert('❌ Please select a file'); return; }
    const token = localStorage.getItem('token');
    if (!token) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', deliveryFile);
      formData.append('matchId', matchId);
      formData.append('description', deliveryDesc);
      const response = await fetch('/api/deliveries', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      if (response.ok) {
        alert('✅ Project delivered successfully!');
        setDeliveryFile(null);
        setDeliveryDesc('');
        if (deliveryFileRef.current) deliveryFileRef.current.value = '';
      } else {
        alert('❌ ' + (data.error || 'Delivery failed'));
      }
    } catch (err) {
      alert('❌ Failed to deliver project');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (paymentId: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ paymentId })
      });
      if (response.ok) {
        alert('✅ Payment completed successfully!');
        loadMatches();
      } else {
        const data = await response.json();
        alert('❌ ' + (data.error || 'Payment failed'));
      }
    } catch (err) {
      alert('❌ Payment failed');
    } finally {
      setLoading(false);
    }
  };

  const filteredJobs = jobs.filter(job =>
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.skills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Briefcase className="h-8 w-8 text-emerald-600" />
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                SkillHive India
              </span>
            </div>
            <div className="flex items-center gap-4">
              {currentUser ? (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">Welcome, {currentUser.name}</span>
                  <div className="relative cursor-pointer" onClick={() => setActiveTab('messages')}>
                    <Bell className="h-5 w-5 text-slate-600" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-medium">
                    {currentUser.name.charAt(0)}
                  </div>
                  {currentUser.role === 'FREELANCER' && (
                    <Button
                      variant="outline"
                      onClick={() => window.location.href = '/profile'}
                      className="text-emerald-600 hover:bg-emerald-50"
                    >
                      <User className="h-4 w-4 mr-2" />
                      View Profile
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCurrentUser(null);
                      localStorage.removeItem('token');
                      localStorage.removeItem('user');
                    }}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Dialog open={signInOpen} onOpenChange={setSignInOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-emerald-600 hover:bg-emerald-700">
                        Sign In
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Welcome Back</DialogTitle>
                        <DialogDescription>Sign in to your account</DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleSignIn} className="space-y-4">
                        <div>
                          <Label htmlFor="signin-email">Email</Label>
                          <Input
                            id="signin-email"
                            name="email"
                            type="email"
                            placeholder="your@email.com"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="signin-password">Password</Label>
                          <Input
                            id="signin-password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            required
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full bg-emerald-600 hover:bg-emerald-700"
                          disabled={loading}
                        >
                          {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                          Sign In
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={signUpOpen} onOpenChange={setSignUpOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline">Sign Up</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Account</DialogTitle>
                        <DialogDescription>Sign up to post jobs or find work</DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleSignUp} className="space-y-4">
                        <div>
                          <Label htmlFor="signup-name">Full Name</Label>
                          <Input
                            id="signup-name"
                            name="name"
                            placeholder="Your name"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="signup-email">Email</Label>
                          <Input
                            id="signup-email"
                            name="email"
                            type="email"
                            placeholder="your@email.com"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="signup-password">Password</Label>
                          <Input
                            id="signup-password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="signup-role">I am a</Label>
                          <Select name="role" defaultValue="FREELANCER">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="FREELANCER">Freelancer</SelectItem>
                              <SelectItem value="EMPLOYER">Employer</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          type="submit"
                          className="w-full bg-emerald-600 hover:bg-emerald-700"
                          disabled={loading}
                        >
                          {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                          Create Account
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Notification Banner */}
        {showNotification && (
          <Card className="mb-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200 border-l-4">
            <CardContent className="p-4">
              <p className="text-emerald-900 font-medium">{notificationMessage}</p>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6 lg:w-auto mb-6 bg-white p-1 shadow-sm">
            <TabsTrigger value="jobs" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Briefcase className="h-4 w-4 mr-2" />
              Jobs
            </TabsTrigger>
            <TabsTrigger value="matches" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <User className="h-4 w-4 mr-2" />
              Matches
            </TabsTrigger>
            <TabsTrigger value="messages" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
            </TabsTrigger>
            <TabsTrigger value="deliveries" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Package className="h-4 w-4 mr-2" />
              Deliveries
            </TabsTrigger>
            <TabsTrigger value="notifications" className="relative data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <Bell className="h-4 w-4 mr-2" />
              Alerts
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="profile" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-2" />
              Profile
            </TabsTrigger>
          </TabsList>

          {/* Jobs Tab */}
          <TabsContent value="jobs" className="space-y-6">
            {/* Post Job Form */}
            <Card className="border-2 border-emerald-100 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-emerald-900">Post a New Job</CardTitle>
                <CardDescription>Fill in the details to find the perfect freelancer</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePostJob} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="title">Job Title</Label>
                      <Input id="title" name="title" placeholder="e.g., React Developer" required />
                    </div>
                    <div>
                      <Label htmlFor="location">Location</Label>
                      <Input id="location" name="location" placeholder="e.g., Mumbai" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Describe the job requirements..."
                      rows={3}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="skills">Skills (comma-separated)</Label>
                      <Input id="skills" name="skills" placeholder="React, Next.js, TypeScript" required />
                    </div>
                    <div>
                      <Label htmlFor="budget">Budget (₹)</Label>
                      <Input id="budget" name="budget" type="number" placeholder="50000" required />
                    </div>
                    <div>
                      <Label htmlFor="duration">Duration</Label>
                      <Select name="duration" defaultValue="1 month">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1 month">1 month</SelectItem>
                          <SelectItem value="3 months">3 months</SelectItem>
                          <SelectItem value="6 months">6 months</SelectItem>
                          <SelectItem value="1 year">1 year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="jobType">Job Type</Label>
                    <Select name="jobType" defaultValue="FULL_TIME">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FULL_TIME">Full Time</SelectItem>
                        <SelectItem value="PART_TIME">Part Time</SelectItem>
                        <SelectItem value="CONTRACT">Contract</SelectItem>
                        <SelectItem value="PROJECT">Project</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                    Post Job
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
              <Input
                placeholder="Search jobs by title, description, or skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Jobs List */}
            <div className="grid gap-4">
              {filteredJobs.map((job) => (
                <Card key={job.id} className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg text-slate-900">{job.title}</CardTitle>
                        <CardDescription className="mt-1">{job.description}</CardDescription>
                      </div>
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                        {job.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {job.skills.map((skill) => (
                        <Badge key={skill} variant="secondary" className="bg-slate-100 text-slate-700">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      {job.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {job.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <IndianRupee className="h-4 w-4" />
                        {job.budget.toLocaleString('en-IN')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {job.duration}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Matches Tab */}
          <TabsContent value="matches" className="space-y-4">
            {matches.length === 0 ? (
              <Card className="p-6 text-center">
                <p className="text-slate-500">No job matches yet. Complete your profile to get better matches!</p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {matches.map((match) => {
                  const jobSkills = Array.isArray(match.job?.skills) ? match.job.skills : [];
                  const displayScore = Math.round(match.overallScore || 0);
                  const isAccepted = match.status === 'ACCEPTED_BY_FREELANCER' || match.status === 'MUTUALLY_ACCEPTED';

                  return (
                    <Card key={match.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <CardTitle className="text-lg">{match.job?.title || 'Job'}</CardTitle>
                            <CardDescription className="mt-1 text-base font-medium text-slate-700">
                              {currentUser?.role === 'EMPLOYER'
                                ? `Freelancer: ${match.freelancer?.user?.name || 'Unknown'}`
                                : `Employer: ${match.job?.employer?.name || 'Unknown'}`}
                            </CardDescription>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-emerald-600">{displayScore}%</div>
                            <div className="text-xs text-slate-500">Match Score</div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {/* Skills Section */}
                        <div className="mb-4">
                          <p className="text-sm font-semibold text-gray-600 mb-2">Job Required Skills:</p>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {jobSkills.slice(0, 5).map((skill) => (
                              <Badge key={skill} variant="secondary" className="bg-slate-100 text-slate-700">
                                {skill}
                              </Badge>
                            ))}
                            {jobSkills.length > 5 && (
                              <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                                +{jobSkills.length - 5} more
                              </Badge>
                            )}
                          </div>

                          {/* Freelancer Skills */}
                          {match.freelancer?.skillsArray && match.freelancer.skillsArray.length > 0 && (
                            <>
                              <p className="text-sm font-semibold text-gray-600 mb-2">Freelancer Skills:</p>
                              <div className="flex flex-wrap gap-2 mb-4">
                                {match.freelancer.skillsArray.slice(0, 5).map((skill: string, idx: number) => (
                                  <Badge key={idx} className="bg-blue-100 text-blue-700">
                                    {skill}
                                  </Badge>
                                ))}
                                {match.freelancer.skillsArray.length > 5 && (
                                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                                    +{match.freelancer.skillsArray.length - 5}
                                  </Badge>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-4">
                          <span className="flex items-center gap-1">
                            <IndianRupee className="h-4 w-4" />
                            {match.job?.budget || '0'}/hr
                          </span>
                          <Badge
                            variant={
                              match.status === 'MUTUALLY_ACCEPTED'
                                ? 'default'
                                : match.status === 'ACCEPTED_BY_FREELANCER'
                                  ? 'secondary'
                                  : 'outline'
                            }
                            className={
                              match.status === 'MUTUALLY_ACCEPTED'
                                ? 'bg-emerald-600 text-white'
                                : ''
                            }
                          >
                            {match.status.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          {match.status === 'PENDING' && (
                            <>
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700"
                                onClick={() => handleMatchAction(match.id, currentUser?.role === 'EMPLOYER' ? 'ACCEPTED_BY_EMPLOYER' : 'ACCEPTED_BY_FREELANCER')}
                                disabled={profileLoading}
                              >
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleMatchAction(match.id, 'REJECTED')}
                                disabled={profileLoading}
                              >
                                Decline
                              </Button>
                            </>
                          )}
                          {match.status === 'ACCEPTED_BY_EMPLOYER' && currentUser?.role === 'FREELANCER' && (
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => handleMatchAction(match.id, 'ACCEPTED_BY_FREELANCER')}
                              disabled={profileLoading}
                            >
                              Accept (Employer interested!)
                            </Button>
                          )}
                          {match.status === 'ACCEPTED_BY_FREELANCER' && currentUser?.role === 'EMPLOYER' && (
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => handleMatchAction(match.id, 'ACCEPTED_BY_EMPLOYER')}
                              disabled={profileLoading}
                            >
                              Accept (Freelancer interested!)
                            </Button>
                          )}
                          {match.status === 'MUTUALLY_ACCEPTED' && currentUser?.role === 'FREELANCER' && (
                            <div className="w-full mt-2 p-3 border rounded-lg bg-slate-50">
                              <p className="text-sm font-medium mb-2">📦 Deliver Project</p>
                              <input
                                type="file"
                                ref={deliveryFileRef}
                                onChange={(e) => setDeliveryFile(e.target.files?.[0] || null)}
                                className="text-sm mb-2 w-full"
                              />
                              <Input
                                placeholder="Description (optional)"
                                value={deliveryDesc}
                                onChange={(e) => setDeliveryDesc(e.target.value)}
                                className="mb-2"
                              />
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700"
                                onClick={() => handleDeliverProject(match.id)}
                                disabled={loading || !deliveryFile}
                              >
                                <Upload className="h-4 w-4 mr-1" />
                                Submit Delivery
                              </Button>
                            </div>
                          )}
                          {match.status === 'MUTUALLY_ACCEPTED' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedConversation(match.id);
                                setActiveTab('messages');
                                loadConversationMessages(match.id);
                              }}
                            >
                              <MessageSquare className="h-4 w-4 mr-1" />
                              Chat
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewFreelancerProfile(match.freelancer)}
                          >
                            View Details
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Freelancer Profile Modal */}
          <Dialog open={showFreelancerModal} onOpenChange={setShowFreelancerModal}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Freelancer Profile</DialogTitle>
                <DialogDescription>Full profile information</DialogDescription>
              </DialogHeader>
              {selectedFreelancerProfile && (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div className="border-b pb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2 mb-3">
                      <User className="h-5 w-5" />
                      Basic Information
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Name</p>
                        <p className="font-medium">{selectedFreelancerProfile.user?.name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{selectedFreelancerProfile.user?.email || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Location</p>
                        <p className="font-medium">{selectedFreelancerProfile.user?.location || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Phone</p>
                        <p className="font-medium">{selectedFreelancerProfile.user?.phone || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="border-b pb-4">
                    <h3 className="font-semibold text-lg mb-3">Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedFreelancerProfile.skillsArray && selectedFreelancerProfile.skillsArray.length > 0 ? (
                        selectedFreelancerProfile.skillsArray.map((skill: string, idx: number) => (
                          <Badge key={idx} className="bg-blue-100 text-blue-800">
                            {skill}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-gray-500">No skills listed</p>
                      )}
                    </div>
                  </div>

                  {/* Experience */}
                  <div className="border-b pb-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2 mb-3">
                      <Briefcase className="h-5 w-5" />
                      Experience
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Years</p>
                        <p className="text-2xl font-bold text-blue-600">{selectedFreelancerProfile.experienceYears || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Completed Jobs</p>
                        <p className="text-2xl font-bold text-green-600">{selectedFreelancerProfile.completedJobs || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Total Earnings</p>
                        <p className="text-lg font-bold text-emerald-600">₹{(selectedFreelancerProfile.totalEarnings || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                      <p className="text-sm">
                        <span className="font-semibold">Fresher:</span> {selectedFreelancerProfile.isFresher ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>

                  {/* Education */}
                  <div className="border-b pb-4">
                    <h3 className="font-semibold text-lg mb-3">Education</h3>
                    {selectedFreelancerProfile.educationArray && selectedFreelancerProfile.educationArray.length > 0 ? (
                      <div className="space-y-3">
                        {selectedFreelancerProfile.educationArray.map((edu: any, idx: number) => (
                          <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                            <p className="font-medium">{edu.degree || 'Degree'}</p>
                            <p className="text-sm text-gray-600">{edu.school || 'Institution'}</p>
                            <p className="text-xs text-gray-500">{edu.year || 'Year N/A'}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">No education information</p>
                    )}
                  </div>

                  {/* Projects */}
                  <div>
                    <h3 className="font-semibold text-lg flex items-center gap-2 mb-3">
                      <Package className="h-5 w-5" />
                      Projects
                    </h3>
                    {selectedFreelancerProfile.projectsArray && selectedFreelancerProfile.projectsArray.length > 0 ? (
                      <div className="space-y-3">
                        {selectedFreelancerProfile.projectsArray.map((project: any, idx: number) => (
                          <div key={idx} className="p-3 border rounded-lg">
                            <p className="font-medium">{project.name || 'Project'}</p>
                            <p className="text-sm text-gray-600 my-1">{project.description || 'No description'}</p>
                            {project.technologies && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {project.technologies.split(',').map((tech: string, tidx: number) => (
                                  <Badge key={tidx} variant="outline" className="text-xs">
                                    {tech.trim()}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">No projects listed</p>
                    )}
                  </div>

                  {/* Additional Info */}
                  <div className="border-t pt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Hourly Rate</p>
                      <p className="text-xl font-bold text-emerald-600">₹{selectedFreelancerProfile.hourlyRate || 'Not set'}/hr</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Bio</p>
                      <p className="text-sm">{selectedFreelancerProfile.bio || 'No bio added'}</p>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Messages Tab */}
          <TabsContent value="messages">
            <Card className="h-[calc(100vh-200px)]">
              <CardContent className="p-0 h-full">
                <div className="flex h-full">
                  {/* Conversations List */}
                  <div className="w-full md:w-80 border-r border-slate-200">
                    <div className="p-4 border-b border-slate-200">
                      <h3 className="font-semibold">Messages</h3>
                    </div>
                    <ScrollArea className="h-[calc(100%-57px)]">
                      {conversations.map((conv) => (
                        <div
                          key={conv.id}
                          onClick={() => {
                            setSelectedConversation(conv.id);
                            loadConversationMessages(conv.id);
                          }}
                          className={`p-4 border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors ${selectedConversation === conv.id ? 'bg-emerald-50' : ''
                            }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-medium">
                                {conv.participantName.charAt(0)}
                              </div>
                              <span className="font-medium text-sm">{conv.participantName}</span>
                            </div>
                            {conv.unreadCount > 0 && (
                              <Badge className="bg-emerald-600 text-white text-xs">
                                {conv.unreadCount}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{conv.lastMessage}</p>
                        </div>
                      ))}
                    </ScrollArea>
                  </div>

                  {/* Chat Area */}
                  {selectedConversation ? (
                    <div className="flex-1 flex flex-col">
                      <div className="p-4 border-b border-slate-200 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                          {
                            conversations.find((c) => c.id === selectedConversation)
                              ?.participantName.charAt(0)
                          }
                        </div>
                        <div>
                          <h3 className="font-semibold">
                            {conversations.find((c) => c.id === selectedConversation)?.participantName}
                          </h3>
                          <p className="text-xs text-slate-500">Online</p>
                        </div>
                      </div>

                      <ScrollArea className="flex-1 p-4">
                        {conversations
                          .find((c) => c.id === selectedConversation)
                          ?.messages.map((msg) => (
                            <div
                              key={msg.id}
                              className={`mb-4 ${msg.senderId === currentUser?.id ? 'flex justify-end' : 'flex justify-start'
                                }`}
                            >
                              <div
                                className={`max-w-[70%] rounded-lg p-3 ${msg.senderId === currentUser?.id
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-900'
                                  }`}
                              >
                                {msg.senderId !== 'u1' && (
                                  <p className="text-xs font-medium mb-1">{msg.senderName}</p>
                                )}
                                <p className="text-sm">{msg.content}</p>
                              </div>
                            </div>
                          ))}
                      </ScrollArea>

                      <div className="p-4 border-t border-slate-200">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Type a message..."
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                          />
                          <Button onClick={handleSendMessage} className="bg-emerald-600 hover:bg-emerald-700">
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-400">
                      <div className="text-center">
                        <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p>Select a conversation to start chatting</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Deliveries Tab */}
          <TabsContent value="deliveries" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-emerald-900">
                  <Package className="h-5 w-5 inline mr-2" />
                  Project Deliveries
                </CardTitle>
                <CardDescription>
                  {currentUser?.role === 'FREELANCER'
                    ? 'Submit your project files for accepted matches'
                    : 'Review project submissions from freelancers'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Freelancer: Submit delivery for mutually accepted matches */}
                {currentUser?.role === 'FREELANCER' && (
                  <div className="space-y-4 mb-6">
                    <h3 className="font-semibold text-sm text-slate-700">Submit a Delivery</h3>
                    {matches.filter((m: any) => m.status === 'MUTUALLY_ACCEPTED').length === 0 ? (
                      <p className="text-sm text-slate-500">No mutually accepted matches yet. Get matched and accepted first!</p>
                    ) : (
                      matches.filter((m: any) => m.status === 'MUTUALLY_ACCEPTED').map((match: any) => (
                        <Card key={match.id} className="border border-slate-200">
                          <CardContent className="pt-4 space-y-3">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-medium">{match.job?.title || 'Job'}</p>
                                <p className="text-sm text-slate-500">Budget: ₹{(match.job?.budget || 0).toLocaleString('en-IN')}</p>
                              </div>
                              <Badge className="bg-emerald-100 text-emerald-800">Active</Badge>
                            </div>
                            <div className="border-t pt-3">
                              <input
                                type="file"
                                ref={deliveryFileRef}
                                onChange={(e) => setDeliveryFile(e.target.files?.[0] || null)}
                                className="text-sm mb-2 w-full"
                              />
                              <Input
                                placeholder="Description of your submission..."
                                value={deliveryDesc}
                                onChange={(e) => setDeliveryDesc(e.target.value)}
                                className="mb-2"
                              />
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700 w-full"
                                onClick={() => handleDeliverProject(match.id)}
                                disabled={loading || !deliveryFile}
                              >
                                <Upload className="h-4 w-4 mr-1" />
                                {loading ? 'Submitting...' : 'Submit Delivery'}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                )}

                {/* All deliveries list */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-sm text-slate-700 border-t pt-4">
                    {currentUser?.role === 'EMPLOYER' ? 'Submissions to Review' : 'Your Submissions'}
                  </h3>
                  {deliveries.length === 0 ? (
                    <p className="text-sm text-slate-500">No deliveries yet.</p>
                  ) : (
                    deliveries.map((delivery: any) => (
                      <Card key={delivery.id} className="border border-slate-200">
                        <CardContent className="pt-4 space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{delivery.job?.title || 'Project'}</p>
                              <p className="text-sm text-slate-500">
                                {delivery.freelancer?.user?.name && `By: ${delivery.freelancer.user.name} • `}
                                {new Date(delivery.submittedAt).toLocaleDateString()}
                              </p>
                              <p className="text-sm text-slate-600 mt-1">{delivery.fileName}</p>
                              {delivery.description && (
                                <p className="text-sm text-slate-500 mt-1">{delivery.description}</p>
                              )}
                            </div>
                            <Badge className={
                              delivery.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                delivery.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                  delivery.status === 'REVISION_REQUESTED' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-blue-100 text-blue-800'
                            }>
                              {delivery.status.replace(/_/g, ' ')}
                            </Badge>
                          </div>

                          {delivery.fileUrl && (
                            <a href={delivery.fileUrl} target="_blank" rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
                              <FileText className="h-3 w-3" /> Download File
                            </a>
                          )}

                          {delivery.feedback && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                              <p className="text-xs font-medium text-yellow-800">Feedback:</p>
                              <p className="text-sm text-yellow-700">{delivery.feedback}</p>
                            </div>
                          )}

                          {/* Employer review actions */}
                          {currentUser?.role === 'EMPLOYER' && delivery.status === 'SUBMITTED' && (
                            <div className="border-t pt-3 space-y-2">
                              <Input
                                placeholder="Feedback (optional)..."
                                value={reviewFeedback}
                                onChange={(e) => setReviewFeedback(e.target.value)}
                              />
                              <div className="flex gap-2">
                                <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700"
                                  onClick={() => handleReviewDelivery(delivery.id, 'APPROVED', reviewFeedback)}
                                  disabled={loading}>
                                  <CheckCircle className="h-4 w-4 mr-1" /> Approve
                                </Button>
                                <Button size="sm" variant="outline" className="flex-1"
                                  onClick={() => handleReviewDelivery(delivery.id, 'REVISION_REQUESTED', reviewFeedback)}
                                  disabled={loading}>
                                  Revision
                                </Button>
                                <Button size="sm" variant="destructive" className="flex-1"
                                  onClick={() => handleReviewDelivery(delivery.id, 'REJECTED', reviewFeedback)}
                                  disabled={loading}>
                                  <XCircle className="h-4 w-4 mr-1" /> Reject
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Approved → show payment */}
                          {delivery.status === 'APPROVED' && (
                            <div className="bg-green-50 border border-green-200 rounded p-3 flex items-center gap-2">
                              <CheckCircle className="h-5 w-5 text-green-600" />
                              <p className="text-sm text-green-700">Project approved! Payment is being processed.</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>

                {/* Payments section */}
                {payments.length > 0 && (
                  <div className="space-y-4 border-t pt-4 mt-6">
                    <h3 className="font-semibold text-sm text-slate-700">
                      <CreditCard className="h-4 w-4 inline mr-1" /> Payments
                    </h3>
                    {payments.map((payment: any) => (
                      <Card key={payment.id} className="border border-slate-200">
                        <CardContent className="pt-4">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-medium">{payment.job?.title || 'Job'}</p>
                              <p className="text-sm text-slate-500">
                                {payment.freelancer?.user?.name && `Freelancer: ${payment.freelancer.user.name}`}
                              </p>
                              <p className="text-lg font-bold text-emerald-600 mt-1">
                                ₹{payment.amount?.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="text-right">
                              <Badge className={payment.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                {payment.status}
                              </Badge>
                              {currentUser?.role === 'EMPLOYER' && payment.status === 'PENDING' && (
                                <Button size="sm" className="mt-2 bg-emerald-600 hover:bg-emerald-700"
                                  onClick={() => handlePayment(payment.id)} disabled={loading}>
                                  <CreditCard className="h-4 w-4 mr-1" /> Pay Now
                                </Button>
                              )}
                              {payment.status === 'COMPLETED' && payment.paidAt && (
                                <p className="text-xs text-slate-500 mt-1">
                                  Paid: {new Date(payment.paidAt).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-lg text-emerald-900">
                      <Bell className="h-5 w-5 inline mr-2" />
                      Notifications
                    </CardTitle>
                    <CardDescription>{unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</CardDescription>
                  </div>
                  {unreadCount > 0 && (
                    <Button variant="outline" size="sm" onClick={async () => {
                      const token = localStorage.getItem('token');
                      if (!token) return;
                      await fetch('/api/notifications', {
                        method: 'PATCH',
                        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify({ markAll: true })
                      });
                      loadNotifications();
                    }}>
                      Mark All Read
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {notifications.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((notif: any) => (
                      <div
                        key={notif.id}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${notif.read
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-blue-50 border-blue-200 hover:bg-blue-100'
                          }`}
                        onClick={() => {
                          if (!notif.read) handleMarkNotificationRead(notif.id);
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">
                                {notif.type === 'MATCH_FOUND' ? '🎯' :
                                  notif.type === 'MATCH_ACCEPTED' ? '✅' :
                                    notif.type === 'DELIVERY' ? '📦' :
                                      notif.type === 'PAYMENT' ? '💰' :
                                        notif.type === 'JOB_POSTED' ? '📋' : '🔔'}
                              </span>
                              <p className="font-semibold text-sm">{notif.title}</p>
                            </div>
                            <p className="text-sm text-slate-600 mt-1">{notif.message}</p>
                            <p className="text-xs text-slate-400 mt-2">
                              {new Date(notif.createdAt).toLocaleString()}
                            </p>
                          </div>
                          {!notif.read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Freelancer Profile</CardTitle>
                <CardDescription>Complete your profile to get better job matches</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Upload Resume */}
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={handleResumeUpload}
                    className="hidden"
                    disabled={!currentUser || loading}
                  />
                  <div
                    onClick={() => {
                      if (!currentUser) {
                        alert('❌ Please sign in first to upload resume');
                        return;
                      }
                      fileInputRef.current?.click();
                    }}
                    className={`border-2 border-dashed border-slate-300 rounded-lg p-8 text-center transition-colors ${currentUser ? 'hover:border-emerald-500 cursor-pointer' : 'opacity-50 cursor-not-allowed'
                      }`}
                  >
                    <FileText className="h-12 w-12 mx-auto mb-4 text-slate-400" />
                    <p className="text-sm text-slate-600 mb-2">Upload your resume (PDF/DOC/DOCX/TXT)</p>
                    <Button
                      variant="outline"
                      className="bg-white"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!currentUser || loading}
                    >
                      {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      <Plus className="h-4 w-4 mr-2" />
                      {loading ? 'Uploading...' : 'Choose File'}
                    </Button>
                  </div>
                </div>

                {/* Profile Form */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      placeholder="Your name"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                      disabled={!currentUser}
                    />
                  </div>
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      placeholder="Tell us about yourself..."
                      rows={4}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                      disabled={!currentUser}
                    />
                  </div>
                  <div>
                    <Label htmlFor="skills">Skills (comma-separated)</Label>
                    <Input
                      id="skills"
                      placeholder="React, Next.js, TypeScript"
                      value={profileForm.skills}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, skills: e.target.value }))}
                      disabled={!currentUser}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="experience">Experience (years)</Label>
                      <Input
                        id="experience"
                        type="number"
                        placeholder="5"
                        value={profileForm.experience}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, experience: e.target.value }))}
                        disabled={!currentUser}
                      />
                    </div>
                    <div>
                      <Label htmlFor="rate">Hourly Rate (₹)</Label>
                      <Input
                        id="rate"
                        type="number"
                        placeholder="500"
                        value={profileForm.rate}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, rate: e.target.value }))}
                        disabled={!currentUser}
                      />
                    </div>
                  </div>
                  <Button
                    onClick={() => handleSaveProfile()}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={!currentUser || profileLoading}
                  >
                    {profileLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {profileLoading ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Job History */}
            <Card>
              <CardHeader>
                <CardTitle>Completed Jobs</CardTitle>
                <CardDescription>Your work history and earnings</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { title: 'E-commerce Platform', rate: 45000, rating: 5 },
                    { title: 'Mobile App UI', rate: 32000, rating: 4 },
                    { title: 'API Development', rate: 28000, rating: 5 }
                  ].map((job, idx) => (
                    <div key={idx} className="flex justify-between items-center p-4 bg-slate-50 rounded-lg">
                      <div>
                        <p className="font-medium">{job.title}</p>
                        <div className="flex items-center gap-1 mt-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${i < job.rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'
                                }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-emerald-600">₹{job.rate.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-slate-500">Completed</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-slate-600">
              © 2024 SkillHive India. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm text-slate-600">
              <a href="#" className="hover:text-emerald-600 transition-colors">About</a>
              <a href="#" className="hover:text-emerald-600 transition-colors">Privacy</a>
              <a href="#" className="hover:text-emerald-600 transition-colors">Terms</a>
              <a href="#" className="hover:text-emerald-600 transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
