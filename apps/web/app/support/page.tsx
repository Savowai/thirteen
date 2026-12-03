import { Page } from "@/components/Page.tsx";

export default function Support() {
  return (
    <Page title="Support" back>
      <div className="panel w-full max-w-md space-y-3 p-5 text-sm leading-relaxed select-text">
        <p><strong>Need help?</strong> Message the friend who invited you. They host this game.</p>
        <p><strong>Forgot your password?</strong> Use the link on the log in screen, or ask the host to reset it.</p>
        <p><strong>Stuck at a table?</strong> Close and reopen the app. Your seat is held for 60 seconds.</p>
        <p><strong>Someone bothering you?</strong> Tap their picture at the table to block or report them.</p>
      </div>
    </Page>
  );
}
