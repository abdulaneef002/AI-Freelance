import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Upload, X, FileText, CheckCircle, AlertCircle } from 'lucide-react';

interface ProjectFile {
  name: string;
  url: string;
  size: number;
}

interface ProjectSubmissionProps {
  matchId: string;
  jobTitle: string;
  jobBudget: number;
  onSubmit: (matchId: string, files: File[], description: string) => Promise<void>;
  userRole: 'FREELANCER' | 'EMPLOYER';
  submission?: {
    id: string;
    status: string;
    description: string;
    files: ProjectFile[];
    submittedAt: string;
    feedback?: string;
  };
  onReview?: (submissionId: string, action: 'approve' | 'reject' | 'request_revision', feedback: string) => Promise<void>;
}

export function ProjectSubmissionComponent({
  matchId,
  jobTitle,
  jobBudget,
  onSubmit,
  userRole,
  submission,
  onReview
}: ProjectSubmissionProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'request_revision' | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      alert('Please select at least one file');
      return;
    }

    setLoading(true);
    try {
      await onSubmit(matchId, files, description);
      setFiles([]);
      setDescription('');
      alert('Project submitted successfully!');
    } catch (error) {
      alert('Failed to submit project');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (action: 'approve' | 'reject' | 'request_revision') => {
    if (!submission || !onReview) return;

    if ((action === 'reject' || action === 'request_revision') && !feedback) {
      alert('Please provide feedback');
      return;
    }

    setReviewAction(action);
    try {
      await onReview(submission.id, action, feedback);
      setFeedback('');
      alert(`Project ${action === 'approve' ? 'approved' : 'updated'} successfully!`);
    } catch (error) {
      alert(`Failed to ${action} project`);
    } finally {
      setReviewAction(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'REVISION_REQUESTED':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  // Freelancer submission form
  if (userRole === 'FREELANCER' && !submission) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Submit Project</CardTitle>
          <CardDescription>{jobTitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium mb-2">Upload Project Files</label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
                id="file-input"
              />
              <label
                htmlFor="file-input"
                className="flex flex-col items-center gap-2 cursor-pointer"
              >
                <Upload className="w-8 h-8 text-gray-400" />
                <span className="text-sm text-gray-600">
                  Click to upload files or drag and drop
                </span>
              </label>
            </div>

            {/* Selected Files */}
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                {files.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-gray-100 p-2 rounded"
                  >
                    <span className="text-sm">{file.name}</span>
                    <button
                      onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-2">Description (Optional)</label>
            <Textarea
              placeholder="Describe your project submission..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          {/* Budget Info */}
          <div className="bg-blue-50 border border-blue-200 rounded p-4">
            <p className="text-sm text-gray-600">Payment Amount Upon Approval</p>
            <p className="text-2xl font-bold text-blue-600">₹{jobBudget.toLocaleString()}</p>
          </div>

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={loading || files.length === 0}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {loading ? 'Submitting...' : 'Submit Project'}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Show submission status
  if (submission) {
    return (
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle>Project Submission</CardTitle>
              <CardDescription>{jobTitle}</CardDescription>
            </div>
            <Badge className={getStatusColor(submission.status)}>
              {submission.status.replace(/_/g, ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Submission Info */}
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Submitted on {new Date(submission.submittedAt).toLocaleDateString()}
            </p>
            {submission.description && (
              <div>
                <p className="text-sm font-medium mb-1">Description</p>
                <p className="text-sm text-gray-700">{submission.description}</p>
              </div>
            )}
          </div>

          {/* Submitted Files */}
          <div>
            <p className="text-sm font-medium mb-2">Submitted Files</p>
            <div className="space-y-2">
              {submission.files.map((file) => (
                <div
                  key={file.url}
                  className="flex items-center gap-2 bg-gray-50 p-3 rounded"
                >
                  <FileText className="w-4 h-4" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:text-blue-700 text-xs"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Feedback (if any) */}
          {submission.feedback && (
            <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
              <p className="text-sm font-medium mb-1">Feedback</p>
              <p className="text-sm text-gray-700">{submission.feedback}</p>
            </div>
          )}

          {/* Employer Review */}
          {userRole === 'EMPLOYER' && submission.status === 'PENDING_REVIEW' && (
            <div className="space-y-4 border-t pt-4">
              <div>
                <label className="block text-sm font-medium mb-2">Feedback (Optional)</label>
                <Textarea
                  placeholder="Enter your feedback..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => handleReview('approve')}
                  disabled={reviewAction !== null}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  {reviewAction === 'approve' ? 'Approving...' : 'Approve'}
                </Button>
                <Button
                  onClick={() => handleReview('request_revision')}
                  disabled={reviewAction !== null}
                  variant="outline"
                  className="flex-1"
                >
                  {reviewAction === 'request_revision' ? 'Requesting...' : 'Request Revision'}
                </Button>
                <Button
                  onClick={() => handleReview('reject')}
                  disabled={reviewAction !== null}
                  variant="destructive"
                  className="flex-1"
                >
                  {reviewAction === 'reject' ? 'Rejecting...' : 'Reject'}
                </Button>
              </div>
            </div>
          )}

          {/* Approved Status */}
          {submission.status === 'APPROVED' && (
            <div className="bg-green-50 border border-green-200 rounded p-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <p className="text-sm text-green-700">Project approved! Payment is being processed.</p>
            </div>
          )}

          {/* Rejected Status */}
          {submission.status === 'REJECTED' && (
            <div className="bg-red-50 border border-red-200 rounded p-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-700">Project rejected. Please contact the employer.</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return null;
}
