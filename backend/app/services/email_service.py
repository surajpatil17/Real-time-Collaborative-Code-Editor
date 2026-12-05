"""Email service for sending room invitations via Gmail SMTP."""

import asyncio
import logging
import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


def _build_invitation_html(
    inviter_name: str,
    invitee_name: str,
    room_name: str,
    role: str,
    invite_url: str,
    message: Optional[str] = None,
) -> str:
    """Build a professional HTML email for room invitation."""
    message_block = ""
    if message:
        message_block = f'''
        <div style="background-color: #f0f4f8; border-left: 4px solid #4f46e5; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 0; color: #374151; font-style: italic;">"{message}"</p>
            <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;">— {inviter_name}</p>
        </div>
        '''

    return f'''
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border-radius: 12px 12px 0 0; padding: 32px; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">
                    &lt;/&gt; CollabCode
                </h1>
                <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0; font-size: 16px;">
                    Real-Time Collaborative Code Editor
                </p>
            </div>

            <!-- Body -->
            <div style="background: white; padding: 32px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                <h2 style="color: #1f2937; margin: 0 0 16px; font-size: 22px;">
                    You're Invited to Collaborate!
                </h2>

                <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 16px;">
                    Hi <strong>{invitee_name}</strong>,
                </p>

                <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 16px;">
                    <strong>{inviter_name}</strong> has invited you to join the coding room
                    <strong style="color: #4f46e5;">"{room_name}"</strong> as an <strong>{role}</strong>.
                </p>

                {message_block}

                <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
                    Click the button below to accept the invitation and start coding together in real-time!
                </p>

                <!-- CTA Button -->
                <div style="text-align: center; margin: 32px 0;">
                    <a href="{invite_url}"
                       style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; text-decoration: none; padding: 14px 40px; border-radius: 8px; font-size: 18px; font-weight: 600; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4);">
                        Join Room
                    </a>
                </div>

                <p style="color: #6b7280; font-size: 14px; margin: 24px 0 0; text-align: center;">
                    Or copy this link: <br>
                    <a href="{invite_url}" style="color: #4f46e5; word-break: break-all;">{invite_url}</a>
                </p>

                <!-- Room Details -->
                <div style="background-color: #f9fafb; border-radius: 8px; padding: 16px; margin-top: 24px;">
                    <h3 style="color: #374151; margin: 0 0 12px; font-size: 16px;">Room Details</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 4px 0; color: #6b7280; font-size: 14px;">Room Name:</td>
                            <td style="padding: 4px 0; color: #1f2937; font-size: 14px; font-weight: 600;">{room_name}</td>
                        </tr>
                        <tr>
                            <td style="padding: 4px 0; color: #6b7280; font-size: 14px;">Your Role:</td>
                            <td style="padding: 4px 0; color: #1f2937; font-size: 14px; font-weight: 600;">{role.capitalize()}</td>
                        </tr>
                        <tr>
                            <td style="padding: 4px 0; color: #6b7280; font-size: 14px;">Invited By:</td>
                            <td style="padding: 4px 0; color: #1f2937; font-size: 14px; font-weight: 600;">{inviter_name}</td>
                        </tr>
                    </table>
                </div>

                <p style="color: #9ca3af; font-size: 12px; margin-top: 24px; text-align: center;">
                    This invitation expires in 7 days. If you didn't expect this invitation, you can safely ignore this email.
                </p>
            </div>

            <!-- Footer -->
            <div style="text-align: center; padding: 24px;">
                <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    CollabCode — Real-Time Collaborative Code Editor
                </p>
            </div>
        </div>
    </body>
    </html>
    '''


async def send_invitation_email_with_status(
    to_email: str,
    invitee_name: str,
    inviter_name: str,
    room_name: str,
    role: str,
    invite_url: str,
    message: Optional[str] = None,
) -> tuple[bool, Optional[str]]:
    """Send an invitation email via Gmail SMTP.

    Returns (True, None) if sent successfully, or (False, error_reason) otherwise.
    """
    if not settings.SMTP_EMAIL or not settings.SMTP_PASSWORD:
        msg_err = "SMTP credentials not configured. Set SMTP_EMAIL and SMTP_PASSWORD in backend/.env"
        logger.error(msg_err)
        return False, msg_err

    try:
        smtp_password = settings.SMTP_PASSWORD.replace(" ", "").strip()
        smtp_email = settings.SMTP_EMAIL.strip()

        # Build email
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"CollabCode: {inviter_name} invited you to '{room_name}'"
        msg["From"] = f"CollabCode <{smtp_email}>"
        msg["To"] = to_email

        # Plain text fallback
        plain_text = f"""
Hi {invitee_name},

{inviter_name} has invited you to join the coding room "{room_name}" as an {role} on CollabCode.

{f'Message from {inviter_name}: "{message}"' if message else ''}

Click this link to join: {invite_url}

This invitation expires in 7 days.

— CollabCode Team
        """.strip()

        # Build HTML
        html_content = _build_invitation_html(
            inviter_name=inviter_name,
            invitee_name=invitee_name,
            room_name=room_name,
            role=role,
            invite_url=invite_url,
            message=message,
        )

        msg.attach(MIMEText(plain_text, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        # Send via Gmail SMTP in a worker thread so the event loop stays responsive
        def _send_sync():
            context = ssl.create_default_context()
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.ehlo()
                server.starttls(context=context)
                server.ehlo()
                server.login(smtp_email, smtp_password)
                server.send_message(msg)

        await asyncio.to_thread(_send_sync)

        logger.info(f"Invitation email sent to {to_email} for room '{room_name}'")
        return True, None

    except smtplib.SMTPAuthenticationError:
        msg_err = "Gmail SMTP authentication failed. Make sure SMTP_PASSWORD is a 16-character Google App Password."
        logger.error(msg_err)
        return False, msg_err
    except Exception as e:
        msg_err = f"Failed to send email: {e}"
        logger.error(f"Failed to send invitation email to {to_email}: {e}")
        return False, msg_err


async def send_invitation_email(
    to_email: str,
    invitee_name: str,
    inviter_name: str,
    room_name: str,
    role: str,
    invite_url: str,
    message: Optional[str] = None,
) -> bool:
    """Send an invitation email via Gmail SMTP. Returns True if sent successfully."""
    sent, _ = await send_invitation_email_with_status(
        to_email=to_email,
        invitee_name=invitee_name,
        inviter_name=inviter_name,
        room_name=room_name,
        role=role,
        invite_url=invite_url,
        message=message,
    )
    return sent
