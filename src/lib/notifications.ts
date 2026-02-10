import { db } from "@/lib/db";

export type NotificationType =
  | "MATCH_FOUND"
  | "MATCH_ACCEPTED"
  | "MATCH_DECLINED"
  | "MUTUAL_ACCEPTANCE"
  | "MESSAGE_RECEIVED"
  | "JOB_POSTED"
  | "APPLICATION_SUBMITTED";

export interface NotificationData {
  type: NotificationType;
  userId: string;
  title: string;
  message: string;
  relatedId?: string; // ID of related match, job, message, etc.
  read?: boolean;
}

/**
 * Send in-app notification
 */
export async function saveNotification(data: NotificationData) {
  try {
    // In this system, we can store notifications in a table if added to schema
    // For now, we can extend the implementation with email notifications below
    console.log("Notification:", data);
    return data;
  } catch (error) {
    console.error("Error saving notification:", error);
    throw error;
  }
}

/**
 * Send email notification for match found
 */
export async function notifyMatchFound(
  freelancerId: string,
  jobId: string,
  jobTitle: string,
  matchScore: number
) {
  try {
    const freelancer = await db.freelancer.findUnique({
      where: { id: freelancerId },
      include: { user: true },
    });

    if (!freelancer) return;

    const notification: NotificationData = {
      type: "MATCH_FOUND",
      userId: freelancer.userId,
      title: "New Job Match Found!",
      message: `You matched with "${jobTitle}" with a ${Math.round(matchScore)}% compatibility score!`,
      relatedId: jobId,
    };

    // In-app notification
    await saveNotification(notification);

    // Email notification (optional - requires email service setup)
    await sendEmailNotification(
      freelancer.user.email,
      notification.title,
      notification.message,
      `Check out this new opportunity: ${jobTitle}`
    );
  } catch (error) {
    console.error("Error notifying match found:", error);
  }
}

/**
 * Notify when match is accepted
 */
export async function notifyMatchAccepted(
  matchId: string,
  acceptedBy: "EMPLOYER" | "FREELANCER"
) {
  try {
    const match = await db.match.findUnique({
      where: { id: matchId },
      include: {
        job: { select: { title: true } },
        freelancer: {
          include: { user: true },
        },
        employer: true,
      },
    });

    if (!match) return;

    if (acceptedBy === "EMPLOYER") {
      // Notify freelancer
      const notification: NotificationData = {
        type: "MATCH_ACCEPTED",
        userId: match.freelancer.userId,
        title: "Match Accepted!",
        message: `The employer accepted your match for "${match.job.title}"!`,
        relatedId: matchId,
      };

      await saveNotification(notification);
      await sendEmailNotification(
        match.freelancer.user.email,
        notification.title,
        notification.message,
        "You can now message the employer!"
      );
    } else {
      // Notify employer
      const notification: NotificationData = {
        type: "MATCH_ACCEPTED",
        userId: match.employerId,
        title: "Match Accepted!",
        message: `The freelancer accepted your match for "${match.job.title}"!`,
        relatedId: matchId,
      };

      await saveNotification(notification);
      await sendEmailNotification(
        match.employer.email,
        notification.title,
        notification.message,
        "Start discussing project details with the freelancer!"
      );
    }
  } catch (error) {
    console.error("Error notifying match accepted:", error);
  }
}

/**
 * Notify when both parties accept (mutual acceptance)
 */
export async function notifyMutualAcceptance(matchId: string) {
  try {
    const match = await db.match.findUnique({
      where: { id: matchId },
      include: {
        job: { select: { title: true, budget: true } },
        freelancer: {
          include: { user: true },
        },
        employer: true,
      },
    });

    if (!match) return;

    // Notify freelancer
    const freelancerNotification: NotificationData = {
      type: "MUTUAL_ACCEPTANCE",
      userId: match.freelancer.userId,
      title: "Match Confirmed!",
      message: `Congratulations! Both you and the employer accepted the match for "${match.job.title}"!`,
      relatedId: matchId,
    };

    await saveNotification(freelancerNotification);
    await sendEmailNotification(
      match.freelancer.user.email,
      freelancerNotification.title,
      freelancerNotification.message,
      `Budget: ₹${match.job.budget}. You can now message the employer.`
    );

    // Notify employer
    const employerNotification: NotificationData = {
      type: "MUTUAL_ACCEPTANCE",
      userId: match.employerId,
      title: "Match Confirmed!",
      message: `Congratulations! Both you and the freelancer accepted the match for "${match.job.title}"!`,
      relatedId: matchId,
    };

    await saveNotification(employerNotification);
    await sendEmailNotification(
      match.employer.email,
      employerNotification.title,
      employerNotification.message,
      `You can now start working with ${match.freelancer.user.name}!`
    );
  } catch (error) {
    console.error("Error notifying mutual acceptance:", error);
  }
}

/**
 * Notify when match is declined
 */
export async function notifyMatchDeclined(
  matchId: string,
  declinedBy: "EMPLOYER" | "FREELANCER"
) {
  try {
    const match = await db.match.findUnique({
      where: { id: matchId },
      include: {
        job: { select: { title: true } },
        freelancer: {
          include: { user: true },
        },
        employer: true,
      },
    });

    if (!match) return;

    if (declinedBy === "EMPLOYER") {
      // Notify freelancer
      const notification: NotificationData = {
        type: "MATCH_DECLINED",
        userId: match.freelancer.userId,
        title: "Match Declined",
        message: `Unfortunately, the employer declined the match for "${match.job.title}". Keep applying to other opportunities!`,
        relatedId: matchId,
      };

      await saveNotification(notification);
    } else {
      // Notify employer
      const notification: NotificationData = {
        type: "MATCH_DECLINED",
        userId: match.employerId,
        title: "Match Declined",
        message: `The freelancer declined your match for "${match.job.title}".`,
        relatedId: matchId,
      };

      await saveNotification(notification);
    }
  } catch (error) {
    console.error("Error notifying match declined:", error);
  }
}

/**
 * Notify new message received
 */
export async function notifyMessageReceived(
  messageId: string,
  senderName: string,
  receiverId: string
) {
  try {
    const receiver = await db.user.findUnique({
      where: { id: receiverId },
    });

    if (!receiver) return;

    const notification: NotificationData = {
      type: "MESSAGE_RECEIVED",
      userId: receiverId,
      title: "New Message",
      message: `${senderName} sent you a message!`,
      relatedId: messageId,
    };

    await saveNotification(notification);
    await sendEmailNotification(
      receiver.email,
      notification.title,
      notification.message,
      "Click to view the message"
    );
  } catch (error) {
    console.error("Error notifying message received:", error);
  }
}

/**
 * Send email notification (stub - implement with email service)
 * This requires integration with SendGrid, Nodemailer, or similar service
 */
async function sendEmailNotification(
  email: string,
  subject: string,
  message: string,
  cta?: string
) {
  try {
    // Stub implementation - replace with actual email service
    console.log(`Email to ${email}: ${subject}`);
    console.log(`Message: ${message}`);
    if (cta) console.log(`CTA: ${cta}`);

    // Example with Node.js built-in (requires implementation):
    // const transporter = nodemailer.createTransport({...});
    // await transporter.sendMail({
    //   from: process.env.EMAIL_FROM,
    //   to: email,
    //   subject,
    //   html: generateEmailHTML(message, cta)
    // });

    // For now, just log it
    return { success: true };
  } catch (error) {
    console.error("Error sending email notification:", error);
    // Don't throw - notifications shouldn't break the main flow
  }
}

/**
 * Helper: Generate HTML for email
 */
function generateEmailHTML(message: string, cta?: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px;">
        <h2 style="color: #333; margin-bottom: 16px;">Freelancer Matching Platform</h2>
        <p style="color: #666; font-size: 16px; line-height: 1.5;">${message}</p>
        ${
          cta
            ? `<div style="margin-top: 20px;">
                <p style="color: #666; font-size: 14px;">${cta}</p>
              </div>`
            : ""
        }
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px;">
          <p>This is an automated message from Freelancer Matching Platform. Please do not reply to this email.</p>
        </div>
      </div>
    </div>
  `;
}
