import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "./ui/PageHeader";

function EmailTest() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    // TEMP DISABLED FOR DEVELOPMENT: email-sending API calls are disabled.
    setLoading(false);
    toast("Email API is temporarily disabled for development.");
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Email Test"
        description="Certificate email delivery is temporarily disabled for development."
      />

      <form onSubmit={handleSend} className="card space-y-4 p-6">
        <div>
          <label className="form-label">
            Test email address (optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com (leave empty to use default test email)"
            className="input-field"
            disabled
          />
          <p className="mt-2 text-xs text-gray-500 dark:text-secondary-400">
            TEMP DISABLED FOR DEVELOPMENT: no request will be sent to the email API.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-secondary"
        >
          Email API Disabled
        </button>
      </form>
    </div>
  );
}

export default EmailTest;


