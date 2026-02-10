import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface Payment {
  id: string;
  amount: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  paymentMethod?: string;
  transactionId?: string;
  createdAt: string;
  paidAt?: string;
  match?: {
    job: {
      title: string;
    };
  };
  freelancer?: {
    user: {
      name: string;
    };
  };
  submission?: {
    id: string;
    status: string;
  };
}

interface PaymentProcessingProps {
  payments: Payment[];
  userRole: 'EMPLOYER' | 'FREELANCER';
  onProcessPayment?: (paymentId: string, method: string) => Promise<void>;
}

export function PaymentProcessingComponent({
  payments,
  userRole,
  onProcessPayment
}: PaymentProcessingProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<Record<string, string>>({});

  const handleProcessPayment = async (paymentId: string) => {
    const method = selectedMethod[paymentId] || 'bank_transfer';
    
    if (!method) {
      alert('Please select a payment method');
      return;
    }

    setProcessingId(paymentId);
    try {
      if (onProcessPayment) {
        await onProcessPayment(paymentId, method);
      }
      alert('Payment processed successfully!');
    } catch (error) {
      alert('Failed to process payment');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'PROCESSING':
        return 'bg-blue-100 text-blue-800';
      case 'FAILED':
      case 'REFUNDED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'PROCESSING':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'FAILED':
      case 'REFUNDED':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-600" />;
    }
  };

  if (payments.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <p className="text-gray-500">No payments to display</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {payments.map((payment) => (
        <Card key={payment.id}>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-lg">
                  {payment.match?.job.title || 'Payment'}
                </CardTitle>
                <CardDescription>
                  {userRole === 'EMPLOYER'
                    ? `To: ${payment.freelancer?.user.name}`
                    : 'Incoming Payment'}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(payment.status)}
                <Badge className={getStatusColor(payment.status)}>
                  {payment.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Amount */}
            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <p className="text-sm text-gray-600">Amount</p>
              <p className="text-3xl font-bold text-blue-600">₹{payment.amount.toLocaleString()}</p>
            </div>

            {/* Payment Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Created</p>
                <p className="text-sm font-medium">
                  {new Date(payment.createdAt).toLocaleDateString()}
                </p>
              </div>
              {payment.paidAt && (
                <div>
                  <p className="text-sm text-gray-500">Paid</p>
                  <p className="text-sm font-medium">
                    {new Date(payment.paidAt).toLocaleDateString()}
                  </p>
                </div>
              )}
              {payment.transactionId && (
                <div className="col-span-2">
                  <p className="text-sm text-gray-500">Transaction ID</p>
                  <p className="text-sm font-mono">{payment.transactionId}</p>
                </div>
              )}
            </div>

            {/* Submission Status */}
            {payment.submission && (
              <div className="bg-gray-50 border rounded p-4">
                <p className="text-xs text-gray-500 uppercase">Linked Submission</p>
                <p className="text-sm font-medium">{payment.submission.status}</p>
              </div>
            )}

            {/* Payment Processing (Employer only, PENDING status) */}
            {userRole === 'EMPLOYER' && payment.status === 'PENDING' && (
              <div className="space-y-4 border-t pt-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Select Payment Method
                  </label>
                  <Select
                    value={selectedMethod[payment.id] || ''}
                    onValueChange={(value) =>
                      setSelectedMethod({ ...selectedMethod, [payment.id]: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="razorpay">Razorpay</SelectItem>
                      <SelectItem value="stripe">Stripe</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={() => handleProcessPayment(payment.id)}
                  disabled={processingId === payment.id}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {processingId === payment.id
                    ? 'Processing Payment...'
                    : 'Process Payment'}
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  By clicking Process Payment, you agree to transfer ₹{payment.amount.toLocaleString()} to the freelancer.
                </p>
              </div>
            )}

            {/* Completed Status Message */}
            {payment.status === 'COMPLETED' && (
              <div className="bg-green-50 border border-green-200 rounded p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-800">Payment Completed</p>
                    <p className="text-xs text-green-700">
                      Transaction ID: {payment.transactionId}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Failed Status Message */}
            {payment.status === 'FAILED' && (
              <div className="bg-red-50 border border-red-200 rounded p-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-sm font-medium text-red-800">Payment Failed</p>
                  <p className="text-xs text-red-700">Please try again or contact support</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
