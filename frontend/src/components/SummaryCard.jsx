import React from 'react';
export default function SummaryCard({title, value, audioText}){
  function speak(){
    if ('speechSynthesis' in window){
      const u = new SpeechSynthesisUtterance(audioText);
      u.lang = 'hi-IN';
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  }
  return (
    <div className="card" onClick={speak} role="button">
      <div className="card-value">{value}</div>
      <div className="card-title">{title}</div>
      <div className="card-audio">🔊</div>
    </div>
  )
}
