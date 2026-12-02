import React, { useState, type FormEvent } from 'react';
import {
  MessageCircle,
  Mail,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Send,
  Phone,
  ExternalLink,
  Loader2,
  User,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../contexts/SiteContext';

export const ContactPage: React.FC = () => {
  const { siteData } = useSite();
  const hp = siteData?.homepage;

  const whatsappPrimary = hp?.whatsappPrimary || '+256755517915';
  const whatsappSecondary = hp?.whatsappSecondary || '+256779871065';
  const contactEmail = hp?.contactEmail || 'supsa1590@gmail.com';
  const contactLocation =
    hp?.contactLocation || 'Seeta University — School of Pharmacy, Mukono, Uganda';
  const socialLinks = hp?.socialLinks || [];

  const cleanWa = (num: string) => num.replace(/[^0-9]/g, '');

  // WhatsApp Contact Form state (routes directly to primary WhatsApp number)
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [messageBody, setMessageBody] = useState('');
  const [waError, setWaError] = useState<string | null>(null);
  const [lastWaUrl, setLastWaUrl] = useState<string | null>(null);

  // Email Subscription state
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    setWaError(null);
    setLastWaUrl(null);

    if (!senderName.trim()) {
      setWaError('Please enter your full name.');
      return;
    }
    if (!messageBody.trim() || messageBody.trim().length < 5) {
      setWaError('Please write a brief message so SUPSA executive can assist you.');
      return;
    }

    const lines = [
      'Hello SUPSA Executive,',
      '',
      `*Name:* ${senderName.trim()}`,
      senderContact.trim() ? `*Email / Phone:* ${senderContact.trim()}` : null,
      `*Subject:* ${topic}`,
      '',
      '*Message:*',
      messageBody.trim(),
    ].filter((l) => l !== null);

    const waUrl = `https://wa.me/${cleanWa(whatsappPrimary)}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;
    setLastWaUrl(waUrl);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!consent) {
      setFeedback({
        type: 'error',
        text: 'Please confirm your consent to subscribe to SUPSA updates.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/public/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), consentGiven: true }),
      });
      setFeedback({ type: 'success', text: res.message });
      setEmail('');
      setConsent(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Subscription failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <section className="bg-[#0B2241] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#132F57] border border-[#00AEEF]/30 px-3.5 py-1 text-xs font-mono uppercase tracking-wider text-[#E0F2FE] mb-4">
            <Phone className="w-3.5 h-3.5 text-[#00AEEF]" /> Contact & Connect
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-5xl mb-3">
            Contact SUPSA
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mx-auto">
            Send an instant inquiry directly to the SUPSA WhatsApp desk or reach the executive team through our official channels.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT: Direct Contact Form -> sends directly to Primary WhatsApp (+256755517915) */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-[#16A34A] mb-2">
                  <MessageCircle className="w-3.5 h-3.5" /> Direct WhatsApp Desk ({whatsappPrimary})
                </span>
                <h2 className="font-display font-bold text-2xl text-[#0B2241]">
                  Send Us a Message
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Fill out the form below and submit to message the official SUPSA primary WhatsApp line directly.
                </p>
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-fullname"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5"
                    >
                      Your Full Name <span className="text-[#C81E2B]">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="contact-fullname"
                        type="text"
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="e.g. Namukasa Sarah"
                        className="w-full rounded-xl border border-[#E2E8F0] pl-10 pr-4 py-2.5 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-sender-info"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5"
                    >
                      Phone Number or Email
                    </label>
                    <input
                      id="contact-sender-info"
                      type="text"
                      value={senderContact}
                      onChange={(e) => setSenderContact(e.target.value)}
                      placeholder="+256 7XX XXX XXX or email"
                      className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5"
                  >
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#0B2241] bg-white focus:border-[#00AEEF] focus:outline-none"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Membership & Portal Access">
                      Membership & Portal Access
                    </option>
                    <option value="Academic Resources & Timetables">
                      Academic Resources & Timetables
                    </option>
                    <option value="Projects, Events & Outreach Partnerships">
                      Projects, Events & Outreach Partnerships
                    </option>
                    <option value="Student Welfare & Executive Office">
                      Student Welfare & Executive Office
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5"
                  >
                    Message <span className="text-[#C81E2B]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder="Write your question, feedback, or partnership inquiry..."
                    className="w-full rounded-xl border border-[#E2E8F0] px-4 py-3 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
                  />
                </div>

                {waError && (
                  <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-[#C81E2B]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{waError}</span>
                  </div>
                )}

                {lastWaUrl && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-[#16A34A]">
                    <span className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Your WhatsApp message draft is ready for {whatsappPrimary}.
                    </span>
                    <a
                      href={lastWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline shrink-0"
                    >
                      Open WhatsApp Now →
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white font-semibold text-sm px-6 py-3 shadow-sm transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Message via WhatsApp
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: Direct Channels + Email Newsletter Subscription */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#16A34A] flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-[#0B2241]">
                    Official WhatsApp Lines
                  </h3>
                  <p className="text-xs text-slate-500">Quick direct chat links</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F1F5F9]">
                  <div>
                    <p className="text-[11px] text-slate-500">Primary WhatsApp</p>
                    <p className="font-mono font-semibold text-sm text-[#0B2241]">
                      {whatsappPrimary}
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${cleanWa(whatsappPrimary)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </a>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F1F5F9]">
                  <div>
                    <p className="text-[11px] text-slate-500">Secondary WhatsApp</p>
                    <p className="font-mono font-semibold text-sm text-[#0B2241]">
                      {whatsappSecondary}
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${cleanWa(whatsappSecondary)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#C81E2B]/10 text-[#C81E2B] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#0B2241]">Campus Office</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{contactLocation}</p>
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-xs font-mono text-[#0284C7] hover:underline mt-1 inline-flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" /> {contactEmail}
                  </a>
                )}
              </div>
            </div>

            {socialLinks.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
                <h3 className="font-display font-bold text-sm text-[#0B2241] mb-3">
                  Social Channels
                </h3>
                <div className="flex flex-wrap gap-2">
                  {socialLinks.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E0F2FE] px-3 py-1.5 text-xs font-semibold text-[#0B2241] transition"
                    >
                      {s.label} <ExternalLink className="w-3 h-3 text-[#0284C7]" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Email Subscription Card */}
            <div className="bg-[#0B2241] text-white rounded-2xl p-6 shadow-md space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#132F57] border border-[#00AEEF]/30 px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-[#00AEEF] mb-2">
                  <Send className="w-3 h-3" /> Email Updates
                </span>
                <h2 className="font-display font-bold text-xl">
                  Stay Connected with SUPSA
                </h2>
                <p className="text-xs text-[#E0F2FE]/80 mt-1">
                  Subscribe to receive SUPSA updates, upcoming events, and academic notices.
                </p>
              </div>

              <form onSubmit={handleSubscribe} className="space-y-3">
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  disabled={submitting}
                  className="w-full rounded-xl border border-[#132F57] bg-[#081933] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#00AEEF] focus:outline-none"
                />

                <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-500 text-[#00AEEF] focus:ring-[#00AEEF]"
                  />
                  <span>
                    I consent to SUPSA securely storing my email address for official association communications.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white font-semibold text-sm py-2.5 px-4 transition inline-flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Subscribing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Subscribe
                    </>
                  )}
                </button>

                {feedback && (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                      feedback.type === 'success'
                        ? 'bg-[#16A34A]/20 text-emerald-200 border border-[#16A34A]/40'
                        : 'bg-[#C81E2B]/20 text-red-200 border border-[#C81E2B]/40'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
export default ContactPage;
