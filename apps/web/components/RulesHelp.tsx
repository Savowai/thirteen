import { Modal } from "./Modal.tsx";

export function RulesHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="space-y-3 text-sm leading-relaxed select-text">
        <p>Be first to empty your hand. Cards rank 3 (low) to 2 (high). Suits break ties: spades, clubs, diamonds, hearts.</p>
        <p>The holder of the 3 of spades starts every game and must include it.</p>
        <p>Plays: single, pair, triple, or a run of 3 or more ranks. A 2 never joins a run. Beat the pile with the same kind and length, higher.</p>
        <p>Pass and you are out until the round resets. When everyone else has passed, the last player leads anything.</p>
        <p className="font-semibold text-gold-light">Bombs beat any normal play, on your turn only. Weakest to strongest:</p>
        <ol className="list-decimal pl-5">
          <li>Triple runs, such as 333 444. Longer wins, then higher.</li>
          <li>Pair runs of 3 or more pairs. Longer wins, then higher.</li>
          <li>Four of a kind. Higher wins.</li>
        </ol>
        <p>Instant win on the deal: a 3 through A run, or all four 2s. The run ranks higher.</p>
        <p>Turns last 45 seconds, then pass. If you are leading, your lowest card is played.</p>
      </div>
    </Modal>
  );
}
