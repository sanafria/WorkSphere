import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { DEPARTMENT_INFO } from '../data/departmentData';
import { Reveal } from './Reveal';

interface ContactFormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface ContactFormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState<ContactFormState>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const validate = (data: ContactFormState): ContactFormErrors => {
    const nextErrors: ContactFormErrors = {};
    if (!data.name.trim() || data.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email.trim() || !emailPattern.test(data.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!data.subject.trim() || data.subject.trim().length < 3) {
      nextErrors.subject = 'Please provide a brief inquiry subject.';
    }
    if (!data.message.trim() || data.message.trim().length < 10) {
      nextErrors.message = 'Please enter a message (at least 10 characters).';
    }
    return nextErrors;
  };

  const handleChange = (
    field: keyof ContactFormState,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setSubmittedName(formData.name.trim());
      setFormData({ name: '', email: '', subject: '', message: '' });
      setErrors({});
    }, 350);
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="bg-[var(--color-bg-canvas)] py-[var(--section-padding-y)]"
    >
      <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-accent-primary)]">
              Get in Touch
            </p>
            <h2
              id="contact-heading"
              className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              Contact the Department
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
              Reach the Department of Information Science &amp; Engineering office at SDM
              College of Engineering and Technology, Dharwad.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Official Address, Phone, Office Hours & Map Placeholder */}
          <Reveal className="lg:col-span-5 space-y-6">
            <div className="rounded-[var(--radius-xl)] border border-[var(--color-sage-400)]/50 bg-[var(--color-sage-50)] p-6 sm:p-7">
              <h3
                className="text-xl font-bold text-[var(--color-sage-900)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Department Office
              </h3>

              <div className="mt-5 space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin
                    className="mt-0.5 h-5 w-5 text-[var(--color-sage-700)] shrink-0"
                    aria-hidden="true"
                  />
                  <address className="not-italic leading-relaxed text-[var(--color-text-secondary)]">
                    {DEPARTMENT_INFO.addressLines.map((line) => (
                      <div key={line} className="first:font-semibold first:text-[var(--color-text-primary)]">
                        {line}
                      </div>
                    ))}
                  </address>
                </div>

                <div className="flex items-start gap-3.5 border-t border-[var(--color-sage-400)]/35 pt-4">
                  <Phone
                    className="mt-0.5 h-5 w-5 text-[var(--color-sage-700)] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-muted)]">
                      Official Department Phone
                    </p>
                    <a
                      href={`tel:+91${DEPARTMENT_INFO.phone}`}
                      className="font-mono-tabular mt-0.5 inline-block text-base font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-sage-800)]"
                    >
                      {DEPARTMENT_INFO.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 border-t border-[var(--color-sage-400)]/35 pt-4">
                  <Clock
                    className="mt-0.5 h-5 w-5 text-[var(--color-sage-700)] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="w-full">
                    <p className="text-xs font-medium text-[var(--color-text-muted)]">
                      Department Office Hours (Editable Placeholder)
                    </p>
                    <dl className="mt-1.5 space-y-1">
                      {DEPARTMENT_INFO.officeHours.map((slot) => (
                        <div
                          key={slot.day}
                          className="flex items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]"
                        >
                          <dt className="font-medium">{slot.day}</dt>
                          <dd className="tabular-nums">{slot.hours}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            {/* Campus Map Placeholder Card in Ocean */}
            <div className="rounded-[var(--radius-xl)] border border-[var(--color-ocean-700)] bg-[var(--color-ocean-800)] p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-sand-200)]">
                Campus Location Placeholder
              </p>
              <h4
                className="mt-2 text-lg font-bold"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SDM College of Engineering and Technology
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ivory-100)]">
                Dhavalagiri, Dharwad, Karnataka. Embed an official interactive campus
                map iframe here when ready, or open campus directions directly.
              </p>
              <a
                href={DEPARTMENT_INFO.mapsQueryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <span>View Campus on Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </Reveal>

          {/* Right Column: Frontend-Validated Contact Form */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-card)] p-6 sm:p-8 shadow-[var(--shadow-sm)]">
              <h3
                className="text-xl font-bold text-[var(--color-text-primary)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Send an Inquiry
              </h3>
              <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
                Frontend inquiry form prototype — submissions validate locally without
                transmitting data to a backend server.
              </p>

              {submittedName && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-5 flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success-text)]"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      Thank you, {submittedName}. Your inquiry has been validated.
                    </p>
                    <p className="mt-1 text-xs">
                      For immediate assistance, please call the department office at{' '}
                      <span className="font-mono-tabular font-semibold">
                        {DEPARTMENT_INFO.phone}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-[var(--color-text-primary)]"
                    >
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      placeholder="Enter your full name"
                      className="mt-1.5 block w-full min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
                    />
                    {errors.name && (
                      <p
                        id="contact-name-error"
                        className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-[var(--color-text-primary)]"
                    >
                      Email Address <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      placeholder="name@example.com"
                      className="mt-1.5 block w-full min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
                    />
                    {errors.email && (
                      <p
                        id="contact-email-error"
                        className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-semibold text-[var(--color-text-primary)]"
                  >
                    Subject <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    value={formData.subject}
                    onChange={(e) => handleChange('subject', e.target.value)}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                    placeholder="Academic inquiry, syllabus question, or department visit"
                    className="mt-1.5 block w-full min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
                  />
                  {errors.subject && (
                    <p
                      id="contact-subject-error"
                      className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-[var(--color-text-primary)]"
                  >
                    Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    value={formData.message}
                    onChange={(e) => handleChange('message', e.target.value)}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    placeholder="Write your message for the department..."
                    className="mt-1.5 block w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-ocean-700)] focus:outline-none"
                  />
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      className="mt-1.5 text-xs font-medium text-[var(--color-error-text)]"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-primary-hover)] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Inquiry'}</span>
                  </button>
                </div>
              </form>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
