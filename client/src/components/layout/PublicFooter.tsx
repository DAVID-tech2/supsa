import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, MapPin, Mail, ExternalLink } from 'lucide-react';
import { useSite } from '../../contexts/SiteContext';

function formatWhatsAppUrl(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}`;
}

export const PublicFooter: React.FC = () => {
  const { siteData } = useSite();
  const hp = siteData?.homepage;
  const logoUrl = hp?.logoUrl || '/assets/brand/supsa-logo.jpg';
  const wa1 = hp?.whatsappPrimary || '+256755517915';
  const wa2 = hp?.whatsappSecondary || '+256779871065';

  return (
    <footer className="bg-[#081933] text-slate-200 border-t border-[#132F57]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={logoUrl}
                alt="SUPSA Official Logo"
                className="w-12 h-12 rounded-full object-cover border border-white/20 bg-[#0B2241]"
              />
              <div>
                <h3 className="font-display font-bold text-lg text-white">SUPSA</h3>
                <p className="text-xs text-[#E0F2FE]/80">
                  Seeta University Pharmacy Students Association
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Representing pharmacy students at Seeta University while promoting
              academic development, professional growth, ethics, and student engagement.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-wider text-[#00AEEF] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-[#00AEEF] transition">
                  About SUPSA
                </Link>
              </li>
              <li>
                <Link to="/leadership" className="hover:text-[#00AEEF] transition">
                  Executive Leadership
                </Link>
              </li>
              <li>
                <Link to="/news" className="hover:text-[#00AEEF] transition">
                  News & Updates
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-[#00AEEF] transition">
                  Blog Articles
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-[#00AEEF] transition">
                  Events & Projects
                </Link>
              </li>
            </ul>
          </div>

          {/* Academic & Portal */}
          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-wider text-[#00AEEF] mb-4">
              Academics & Portal
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/academic" className="hover:text-[#00AEEF] transition">
                  Academic & Professional
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-[#00AEEF] transition">
                  Public Resources
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-[#00AEEF] transition">
                  Photo Gallery
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#00AEEF] transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[#00AEEF] font-semibold hover:underline">
                  Member Login →
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & WhatsApp */}
          <div className="space-y-3">
            <h4 className="font-display font-semibold text-sm uppercase tracking-wider text-[#00AEEF] mb-4">
              Connect & Contact
            </h4>
            <p className="flex items-start gap-2 text-sm text-slate-300">
              <MapPin className="w-4 h-4 text-[#00AEEF] shrink-0 mt-0.5" />
              <span>{hp?.contactLocation || 'Seeta University, Mukono, Uganda'}</span>
            </p>
            <a
              href={`mailto:${hp?.contactEmail || 'supsa1590@gmail.com'}`}
              className="flex items-center gap-2 text-sm text-slate-300 hover:text-[#00AEEF]"
            >
              <Mail className="w-4 h-4 text-[#00AEEF] shrink-0" />
              <span>{hp?.contactEmail || 'supsa1590@gmail.com'}</span>
            </a>
            <div className="space-y-2 pt-1">
              <a
                href={formatWhatsAppUrl(wa1)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg bg-[#132F57] px-3 py-2 text-xs font-medium text-white hover:bg-[#16A34A] transition"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Primary: +256 755 517915</span>
              </a>
              <a
                href={formatWhatsAppUrl(wa2)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg bg-[#132F57] px-3 py-2 text-xs font-medium text-white hover:bg-[#16A34A] transition"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Additional: +256 779 871065</span>
              </a>
            </div>
            {hp?.socialLinks && hp.socialLinks.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {hp.socialLinks.map((s, idx) => (
                  <a
                    key={idx}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-xs hover:border-[#00AEEF] hover:text-[#00AEEF]"
                  >
                    {s.label}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Seeta University Pharmacy Students Association (SUPSA). All rights reserved.
          </p>
          <p className="text-slate-400">
            Unity and Solidarity • Professionalism • Inclusivity and Equity
          </p>
          <p className="font-semibold text-[#00AEEF]">
            Developed By Aklon
          </p>
        </div>
      </div>
    </footer>
  );
};

