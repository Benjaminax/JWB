import React, { useState } from "react";
import { Twitter, Linkedin, Github, Mail } from "lucide-react";

interface FooterProps {
  onNavigate: (page: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('http://localhost:3001/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, name: 'Subscriber' }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage('Successfully subscribed to newsletter!');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(data.message || 'Failed to subscribe');
      }
    } catch (error) {
      setStatus('error');
      setMessage('Failed to subscribe. Please try again.');
    }
  };

  return (
    <footer className="border-t border-[#eeeeee] bg-white pt-16 pb-8 px-8 lg:px-16">
      <div className="max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-x-8 gap-y-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <div 
              className="flex items-center mb-6 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => window.location.href = '/'}
            >
              <img src="/logo.svg" alt="JWB Core Logo" className="h-14 w-auto" />
              <span className="text-2xl ml-3" style={{ fontFamily: "var(--font-display)", fontWeight: 600, letterSpacing: "-0.02em", color: "#000000" }}>JWB CORE</span>
            </div>
            <p className="text-sm text-[#757575] leading-relaxed mb-6 max-w-sm mt-2">
              The leading certification and compliance platform for health tech applications across Africa. Ensuring your data is secure and interoperable.
            </p>
            <div className="flex items-center gap-4 text-[#757575]">
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors"><Twitter size={20} /></a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors"><Linkedin size={20} /></a>
              <a href="https://github.com/kojob/Read-Data" target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors"><Github size={20} /></a>
            </div>
          </div>
          
          <div className="flex flex-col gap-3">
            <h5 className="font-semibold text-[#212121] mb-2">Product</h5>
            <button onClick={() => onNavigate('products')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Features</button>
            <button onClick={() => onNavigate('products#afhit-certs')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Certification Levels</button>
            <button onClick={() => onNavigate('pricing')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Pricing</button>
            <button onClick={() => onNavigate('products#cicd-actions')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Integrations</button>
            <button onClick={() => onNavigate('changelog')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Changelog</button>
          </div>
          
          <div className="flex flex-col gap-3">
            <h5 className="font-semibold text-[#212121] mb-2">Resources</h5>
            <button onClick={() => onNavigate('docs-getting-started')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Documentation</button>
            <button onClick={() => onNavigate('docs-api')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">API Reference</button>
            <button onClick={() => onNavigate('docs-getting-started')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Developer Guides</button>
            <button onClick={() => onNavigate('blog')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Blog</button>
            <button onClick={() => onNavigate('help-center')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Help Center</button>
          </div>

          <div className="flex flex-col gap-3">
            <h5 className="font-semibold text-[#212121] mb-2">Legal</h5>
            <button onClick={() => onNavigate('privacy')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Privacy Policy</button>
            <button onClick={() => onNavigate('terms')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">Terms of Service</button>
            <button onClick={() => onNavigate('products#privacy-engine')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">HIPAA Compliance</button>
            <button onClick={() => onNavigate('products#privacy-engine')} className="text-sm text-left text-[#757575] hover:text-black transition-colors">GDPR Info</button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto mb-16">
          <div className="text-center">
            <h5 className="font-semibold text-[#212121] mb-4">Subscribe to our newsletter</h5>
            <p className="text-sm text-[#757575] mb-4">Get the latest updates on compliance standards and platform features.</p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 px-4 py-2 border border-[#e0e0e0] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-black"
                disabled={status === 'loading'}
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="px-4 py-2 bg-black text-white rounded-md text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {status === 'loading' ? (
                  'Subscribing...'
                ) : (
                  <>
                    <Mail size={16} />
                    Subscribe
                  </>
                )}
              </button>
            </form>
            {status === 'success' && (
              <p className="text-sm text-green-600 mt-2">{message}</p>
            )}
            {status === 'error' && (
              <p className="text-sm text-red-600 mt-2">{message}</p>
            )}
          </div>
        </div>
        
        <div className="pt-8 border-t border-[#eeeeee] flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-sm text-[#9e9e9e]">© 2026 JWB Core. All rights reserved.</span>
          <div className="flex gap-4">
            <span className="text-sm text-[#9e9e9e] cursor-pointer hover:text-black">English (US)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
