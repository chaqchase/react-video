"use client";

import { useState } from "react";
import { embeds, embedSource } from "react-video-kit/embeds";
import { VideoPlayer } from "react-video-kit/player";

const sample = "/media/sample-720.mp4";
const plugins = [embeds()];

export default function Embeds() {
  const [src, setSrc] = useState(sample);
  const [error, setError] = useState(false);
  return (
    <>
      <VideoPlayer key={src} src={src} poster="/media/poster.jpg" plugins={plugins} load="visible" />
      <form
        className="flex flex-wrap items-center gap-2 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          const url = String(new FormData(event.currentTarget).get("url")).trim();
          const valid = embedSource(url) !== null;
          setError(!valid);
          if (valid) setSrc(url);
        }}
      >
        <input
          name="url"
          type="url"
          required
          aria-label="YouTube or Vimeo URL"
          placeholder="YouTube or Vimeo URL"
          className="site-field min-w-0 grow"
          onChange={() => setError(false)}
        />
        <button className="btn btn-primary" type="submit">
          Load video
        </button>
        {src !== sample && (
          <button
            type="reset"
            className="btn"
            onClick={() => {
              setSrc(sample);
              setError(false);
            }}
          >
            Local sample
          </button>
        )}
        {error && <span role="alert">Enter a public HTTPS video link from YouTube or Vimeo.</span>}
      </form>
    </>
  );
}
