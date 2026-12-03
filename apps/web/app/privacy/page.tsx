import { Page } from "@/components/Page.tsx";

export default function Privacy() {
  return (
    <Page title="Privacy" back>
      <div className="panel w-full max-w-md space-y-3 p-5 text-sm leading-relaxed select-text">
        <p>Thirteen is a private, invite only game for friends. There are no ads, purchases, coins or betting.</p>
        <p>
          <strong>What is stored:</strong> your username, email, a scrambled copy of your password, your avatar, wins and games played, your block list, and any reports you send. The email is used for signing in and password reset.
        </p>
        <p>
          <strong>Table chat</strong> is kept only with its table, up to the last 50 messages, and is erased when the table closes.
        </p>
        <p>The host who invited you can see usernames, emails, game totals and reports.</p>
        <p>Data is held by Supabase (accounts), Cloudflare (live tables) and Vercel (the app). It is not sold or shared for advertising.</p>
        <p>Delete your account at any time from My Profile.</p>
      </div>
    </Page>
  );
}
