/* Move already-rendered recognition nodes; reading, audio, and progress logic stay on their original controls. */
window.BiyoriN5ReadingLayout=Object.freeze({
  arrange(card,grouped=false){
    const entry=card?.querySelector(grouped?'.entry.tenCard':'.entry');
    if(!entry||entry.classList.contains('n5ReadingEntry'))return;
    const term=entry.querySelector('.term'),art=entry.querySelector('.art');
    if(!term||!art)return;
    const create=className=>Object.assign(document.createElement('div'),{className});
    const main=create('n5ReadingMain'),visual=create('n5ReadingVisual');
    const example=grouped?create('n5ReadingExample example'):card.querySelector('#example');
    if(grouped)for(const query of ['.tenCn','#groupSentence','#groupCn']){
      const elem=card.querySelector(query);if(elem)example.append(elem);
    }
    const note=card.querySelector('.wu-memory'),tip=card.querySelector('#wordVoiceTip');
    const caption=card.querySelector('.fcCaption');
    entry.classList.add('n5ReadingEntry');
    main.append(term);
    if(tip)main.append(tip);
    if(note)main.append(note);
    visual.append(art);
    if(caption)visual.append(caption);
    if(example)visual.append(example);
    entry.append(main,visual);
  }
});
