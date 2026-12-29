import React, { useState } from 'react';
import { ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import Modal from './Modal';

const SANDSLAB_LOGO = 'https://soft.sandslab.com/soft_images/Logo.png';
const SANDSLAB_WHATSAPP = '918075501121';
const SANDSLAB_PHONE = '919895765626';
const SANDSLAB_PRODUCTS = 'https://sandslab.com/products/';
const SANDSLAB_MAPS = 'https://maps.app.goo.gl/xH2EyPm56Bi9Nngw9';

export default function FooterCredit({ showBrandLine = true }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <footer className="mt-10 border-t border-slate-200 dark:border-slate-800 py-6 px-4 text-center text-xs text-slate-400 dark:text-slate-500 space-y-1.5">
        {showBrandLine && (
          <p>
            <span className="font-bold text-rose-600">i</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">Mart</span> Flight Pricing • Fares are subject to seat availability at the time of booking.
          </p>
        )}
        <p>
          Engineered by{' '}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="font-bold text-orange-600 dark:text-amber-400 hover:underline cursor-pointer"
          >
            SaNDS Lab
          </button>
        </p>
      </footer>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="SaNDS Lab"
        subtitle="Software Engineering & Digital Solutions"
        maxWidth="max-w-sm"
      >
        <div className="space-y-5 text-center">
          <div className="flex justify-center py-2">
            <div className="rounded-2xl bg-slate-50 dark:bg-white p-4 border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center shadow-xs">
              <img
                src={SANDSLAB_LOGO}
                alt="SaNDS Lab Logo"
                className="h-16 w-auto max-w-[200px] object-contain"
              />
            </div>
          </div>

          <a
            href={SANDSLAB_MAPS}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-orange-300 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-slate-800 px-3.5 py-2.5 flex items-start gap-2.5 text-left text-xs text-slate-600 dark:text-slate-300 transition-colors"
          >
            <MapPin className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-slate-900 dark:text-white">SaNDSLab - @Infopark</div>
              <div className="leading-relaxed">
                Chandanam Block, Thrissur Infopark, Thrissur, Kerala, India - 680308
              </div>
              <div className="mt-1 inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-amber-400">
                <span>View on Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </div>
            </div>
          </a>

          <div className="space-y-2.5 text-left">
            <a
              href={`https://wa.me/${SANDSLAB_WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors"
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-emerald-100 leading-tight">
                  Contact on WhatsApp
                </div>
                <div className="font-mono">+91 80755 01121</div>
              </div>
              <ExternalLink className="h-4 w-4 opacity-80 shrink-0" />
            </a>

            <a
              href={`tel:+${SANDSLAB_PHONE}`}
              className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white transition-colors"
            >
              <Phone className="h-5 w-5 text-orange-500 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                  Call by Phone
                </div>
                <div className="font-mono">+91 98957 65626</div>
              </div>
            </a>

            <a
              href={SANDSLAB_PRODUCTS}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:brightness-105 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all"
            >
              <span>Our Latest Projects</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}
