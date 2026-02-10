'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Mail, Briefcase, Award, DollarSign, Star } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/');
        return;
      }

      try {
        const response = await fetch('/api/freelancers', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setProfile(data.freelancer);
        } else {
          setError('Failed to load profile');
        }
      } catch (err) {
        setError('Error loading profile');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-4">
        <div className="max-w-2xl mx-auto">
          <p className="text-center text-slate-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-4">
        <div className="max-w-2xl mx-auto">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6">
              <p className="text-red-700">{error || 'Profile not found'}</p>
            </CardContent>
          </Card>
          <Button onClick={() => router.push('/')} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const skills = JSON.parse(profile.skills || '[]');
  const education = profile.education ? JSON.parse(profile.education) : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900">{profile.user?.name || 'Freelancer'}</h1>
            <p className="text-slate-600 mt-2 flex items-center gap-2">
              <Mail className="h-4 w-4" />
              {profile.user?.email}
            </p>
          </div>
          <Button variant="outline" onClick={() => router.push('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>

        {/* Main Content Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Bio */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-700">{profile.bio || 'No bio provided'}</p>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-slate-600">Hourly Rate</p>
                <p className="text-2xl font-bold text-emerald-600 flex items-center gap-1">
                  <DollarSign className="h-5 w-5" />
                  {profile.hourlyRate || 0}/hr
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Experience</p>
                <p className="text-2xl font-bold text-blue-600">{profile.experienceYears || 0} yrs</p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Jobs Completed</p>
                <p className="text-2xl font-bold text-purple-600 flex items-center gap-1">
                  <Briefcase className="h-5 w-5" />
                  {profile.completedJobs || 0}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Skills */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Skills</CardTitle>
            <CardDescription>Professional expertise</CardDescription>
          </CardHeader>
          <CardContent>
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {skills.map((skill: string, idx: number) => (
                  <Badge key={idx} className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200">
                    {skill}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No skills added yet</p>
            )}
          </CardContent>
        </Card>

        {/* Education */}
        {education.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Education</CardTitle>
              <CardDescription>Academic background</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {education.map((edu: any, idx: number) => (
                <div key={idx} className="p-4 border border-slate-200 rounded-lg">
                  <p className="font-semibold text-slate-900">{edu.degree || 'Degree'}</p>
                  <p className="text-slate-600">{edu.institution || 'Institution'}</p>
                  {edu.year && <p className="text-sm text-slate-500">Year: {edu.year}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Earnings */}
        {profile.totalEarnings > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-yellow-500" />
                Total Earnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-emerald-600">
                ₹{profile.totalEarnings?.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
