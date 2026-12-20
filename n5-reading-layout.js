/* Move already-rendered recognition nodes; reading, audio, and progress logic stay on their original controls. */
window.BiyoriN5ReadingLayout=Object.freeze({
  arrange(card,grouped=false){
    const entry=card?.querySelector(grouped?'.entry.tenCard':'.entry');
    if(!entry||entry.classList.contains('n5ReadingEntry'))return;
    const term=entry.querySelector('.term'),art=entry.querySelector('.art');
    if(!term||!art)return;
    const create=className=>Object.assign(document.createElement('div'),{className});
    const controls=create('n5ReadingWordControls');
    const example=grouped?create('n5ReadingExample example'):card.querySelector('#example');
    if(grouped)for(const query of ['.tenCn','#groupSentence','#groupCn']){
      const elem=card.querySelector(query);if(elem)example.append(elem);
    }
    const note=card.querySelector('.wu-memory'),tip=card.querySelector('#wordVoiceTip');
    const caption=card.querySelector('.fcCaption');
    entry.classList.add('n5ReadingEntry');
    // On wide screens, keep metadata and audio compact without turning
    // the headword and the illustration into separate columns.
    const heading=term.querySelector('h2');
    if(heading){while(heading.nextSibling)controls.append(heading.nextSibling);term.append(controls);}
    entry.append(term);
    if(tip)(heading?controls:entry).append(tip);
    const media=create('n5ReadingMedia'),picture=create('n5ReadingPicture'),context=create('n5ReadingContext');
    picture.append(art);
    if(caption)picture.append(caption);
    media.append(picture);
    if(example)context.append(example);
    if(note)context.append(note);
    if(context.childNodes.length)media.append(context);
    entry.append(media);
  }
});
