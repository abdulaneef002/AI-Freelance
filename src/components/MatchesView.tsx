import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Match {
  id: string;
  job: {
    id: string;
    title: string;
    budget: number;
    duration: string;
  };
  freelancer?: {
    id: string;
    user: {
      name: string;
      email: string;
    };
  };
  employer?: {
    id: string;
    name: string;
  };
  skillMatchScore: number;
  budgetMatchScore: number;
  overallScore: number;
  status: string;
}

interface MatchesViewProps {
  matches: Match[];
  userRole: 'EMPLOYER' | 'FREELANCER';
  onAccept: (matchId: string) => Promise<void>;
  onReject: (matchId: string) => Promise<void>;
  loading?: boolean;
}

export function MatchesView({ matches, userRole, onAccept, onReject, loading = false }: MatchesViewProps) {
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const handleAccept = async (matchId: string) => {
    setAcceptingId(matchId);
    try {
      await onAccept(matchId);
    } finally {
      setAcceptingId(null);
    }
  };

  const handleReject = async (matchId: string) => {
    setRejectingId(matchId);
    try {
      await onReject(matchId);
    } finally {
      setRejectingId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'MUTUALLY_ACCEPTED':
        return 'bg-green-100 text-green-800';
      case 'ACCEPTED_BY_EMPLOYER':
      case 'ACCEPTED_BY_FREELANCER':
        return 'bg-blue-100 text-blue-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-4">
      {matches.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-gray-500">No matches found</p>
          </CardContent>
        </Card>
      ) : (
        matches.map((match) => (
          <Card key={match.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle>{match.job.title}</CardTitle>
                  <CardDescription>
                    {userRole === 'EMPLOYER' 
                      ? `Freelancer: ${match.freelancer?.user.name}`
                      : `Employer: ${match.employer?.name}`
                    }
                  </CardDescription>
                </div>
                <Badge className={getStatusColor(match.status)}>
                  {match.status.replace(/_/g, ' ')}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Match Scores */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm font-medium">Skill Match</p>
                  <p className="text-2xl font-bold text-blue-600">{Math.round(match.skillMatchScore)}%</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Budget Match</p>
                  <p className="text-2xl font-bold text-green-600">{Math.round(match.budgetMatchScore)}%</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Overall Score</p>
                  <p className="text-2xl font-bold text-purple-600">{Math.round(match.overallScore)}%</p>
                </div>
              </div>

              {/* Job Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Budget</p>
                  <p className="font-semibold">₹{match.job.budget.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Duration</p>
                  <p className="font-semibold">{match.job.duration}</p>
                </div>
              </div>

              {/* Action Buttons */}
              {match.status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleAccept(match.id)}
                    disabled={loading || acceptingId === match.id}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {acceptingId === match.id ? 'Accepting...' : 'Accept Match'}
                  </Button>
                  <Button
                    onClick={() => handleReject(match.id)}
                    disabled={loading || rejectingId === match.id}
                    variant="outline"
                    className="flex-1"
                  >
                    {rejectingId === match.id ? 'Rejecting...' : 'Reject'}
                  </Button>
                </div>
              )}

              {match.status === 'ACCEPTED_BY_FREELANCER' && userRole === 'EMPLOYER' && (
                <Button
                  onClick={() => handleAccept(match.id)}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Accept to Start Chat
                </Button>
              )}

              {match.status === 'ACCEPTED_BY_EMPLOYER' && userRole === 'FREELANCER' && (
                <Button
                  onClick={() => handleAccept(match.id)}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Accept to Start Chat
                </Button>
              )}

              {match.status === 'MUTUALLY_ACCEPTED' && (
                <Button className="w-full" variant="default">
                  Open Chat
                </Button>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
