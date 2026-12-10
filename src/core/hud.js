/** 2D overlays on top of the scene: the "click for full screen" tag and the exit button. */
export class Hud {
  constructor() {
    this.hint = document.createElement('div');
    this.hint.className = 'hint';
    this.hint.textContent = 'Click for full screen';

    this.exit = document.createElement('button');
    this.exit.type = 'button';
    this.exit.className = 'exit-full';
    this.exit.innerHTML = '<kbd>Esc</kbd> Exit full screen';

    document.body.append(this.hint, this.exit);
  }

  /** Show the tag next to the cursor (client px). */
  showHint(x, y) {
    this.hint.style.transform = `translate(${Math.round(x + 14)}px, ${Math.round(y + 20)}px)`;
    this.hint.classList.add('show');
  }

  hideHint() {
    this.hint.classList.remove('show');
  }

  showExit(on) {
    this.exit.classList.toggle('show', on);
    if (!on) this.exit.blur();
  }

  onExit(fn) {
    this.exit.addEventListener('click', fn);
  }
}
