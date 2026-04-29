import React, { ChangeEvent, FormEvent, useState } from 'react';
import './App.css';

type CandidateForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  education: string;
  workExperience: string;
};

const initialForm: CandidateForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  education: '',
  workExperience: '',
};

function App() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CandidateForm>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof CandidateForm | 'cv', string>>>({});
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: Partial<Record<keyof CandidateForm | 'cv', string>> = {};
    (Object.keys(form) as Array<keyof CandidateForm>).forEach((field) => {
      if (!form[field].trim()) {
        nextErrors[field] = 'This field is required.';
      }
    });

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!cvFile) {
      nextErrors.cv = 'CV file is required.';
    } else {
      const allowed = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      if (!allowed.includes(cvFile.type)) {
        nextErrors.cv = 'Only PDF and DOCX files are allowed.';
      }
    }

    return nextErrors;
  };

  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setCvFile(file);
    setErrors((prev) => ({ ...prev, cv: '' }));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError('');
    setStatusMessage('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    if (cvFile) {
      payload.append('cv', cvFile);
    }

    try {
      setIsSubmitting(true);
      const response = await fetch('http://localhost:3010/api/candidates', {
        method: 'POST',
        body: payload,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? 'Could not create candidate.');
      }

      setStatusMessage('Candidate added successfully.');
      setForm(initialForm);
      setCvFile(null);
      setErrors({});
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unexpected network error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="App">
      <main className="dashboard">
        <h1>Recruiter Dashboard</h1>
        <p>Manage your candidate pipeline from one place.</p>
        <button className="primary-btn" onClick={() => setShowForm(true)} type="button">
          Add candidate
        </button>

        {showForm && (
          <section className="candidate-card" aria-label="Add candidate form">
            <h2>Add new candidate</h2>
            <form onSubmit={onSubmit} noValidate>
              <label htmlFor="firstName">First name</label>
              <input id="firstName" name="firstName" value={form.firstName} onChange={onChange} />
              {errors.firstName && <span className="error-text">{errors.firstName}</span>}

              <label htmlFor="lastName">Last name</label>
              <input id="lastName" name="lastName" value={form.lastName} onChange={onChange} />
              {errors.lastName && <span className="error-text">{errors.lastName}</span>}

              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" value={form.email} onChange={onChange} />
              {errors.email && <span className="error-text">{errors.email}</span>}

              <label htmlFor="phone">Phone</label>
              <input id="phone" name="phone" value={form.phone} onChange={onChange} />
              {errors.phone && <span className="error-text">{errors.phone}</span>}

              <label htmlFor="address">Address</label>
              <input id="address" name="address" value={form.address} onChange={onChange} />
              {errors.address && <span className="error-text">{errors.address}</span>}

              <label htmlFor="education">Education</label>
              <input id="education" name="education" value={form.education} onChange={onChange} />
              {errors.education && <span className="error-text">{errors.education}</span>}

              <label htmlFor="workExperience">Work experience</label>
              <textarea
                id="workExperience"
                name="workExperience"
                value={form.workExperience}
                onChange={onChange}
              />
              {errors.workExperience && <span className="error-text">{errors.workExperience}</span>}

              <label htmlFor="cv">CV (PDF or DOCX)</label>
              <input
                id="cv"
                name="cv"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={onFileChange}
              />
              {errors.cv && <span className="error-text">{errors.cv}</span>}

              <button className="primary-btn" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save candidate'}
              </button>
            </form>
          </section>
        )}

        {statusMessage && (
          <p role="status" aria-live="polite" className="success-text">
            {statusMessage}
          </p>
        )}
        {submitError && (
          <p role="alert" className="error-text">
            {submitError}
          </p>
        )}
      </main>
    </div>
  );
}

export default App;
