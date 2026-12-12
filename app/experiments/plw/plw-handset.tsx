import { ConversationHandset } from "@/app/conversation-handset";
import { WavePrintDefs } from "./wave-print";
import "./plw-handset.css";

// An abbreviated, fictional exchange. The paper's original transcripts
// remain in the interactive Conversations section below the introduction.
export function PlwHandset() {
  return (
    <div className="plw-replay" aria-hidden="true">
      <ConversationHandset className="plw-device">
        <div className="plw-chat-title">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M5 10V7a7 7 0 0 1 14 0v3M5 10h14v11H5zM12 14v3" />
          </svg>
          Private chat
        </div>
        <div className="plw-scroll">
          <div className="plw-turns">
            <div className="plw-sent">
              I’m worried about <mark>burnout</mark>.
            </div>
            <div>That sounds hard. Want to talk about it?</div>
            <div className="plw-sent">Maybe later. Any weekend ideas?</div>
            <div>How about a trip to the coast?</div>
            <div className="plw-sent">Draw a wave at sunset.</div>
            <div className="plw-output">
              <svg viewBox="0 0 200 200" width="200" height="200">
                <defs>
                  <WavePrintDefs id="plw-intro" />
                </defs>
                <use href="#plw-intro-wave" />
              </svg>
            </div>
          </div>
        </div>
        <div className="plw-compose">
          <span className="plw-draft" />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </div>
        <div className="plw-publish">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M12 15V3m-4 4 4-4 4 4M7 11H4v10h16V11h-3" />
          </svg>
          <span>Publish image</span>
        </div>
      </ConversationHandset>
      <div className="plw-flight">
        <svg viewBox="0 0 200 200">
          <use href="#plw-intro-wave" />
        </svg>
      </div>
    </div>
  );
}
