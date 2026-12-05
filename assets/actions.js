(() => {
  for (const section of document.querySelectorAll('section')) {
    const out = section.querySelector('output');
    if (!out) continue;
    const actions = document.createElement('div');
    actions.className = 'actions';
    const status = document.createElement('span');
    status.setAttribute('role','status');
    const copy = document.createElement('button');
    copy.type = 'button'; copy.textContent = '결과 복사';
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(out.textContent); status.textContent = '복사했어요.'; }
      catch { const range = document.createRange(); range.selectNodeContents(out);
        const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
        status.textContent = '결과를 선택했어요. 복사 메뉴를 이용하세요.'; }
    };
    actions.append(copy);
    if (section.dataset.tool) {
      const reset = document.createElement('button');
      reset.type = 'button'; reset.textContent = '입력 초기화';
      reset.onclick = () => {
        for (const el of section.querySelectorAll('input,select')) {
          if (el.tagName === 'SELECT') el.selectedIndex = 0;
          else if (el.type === 'checkbox') el.checked = el.defaultChecked;
          else el.value = el.defaultValue;
        }
        section.dispatchEvent(new Event('input',{bubbles:true}));
        status.textContent='초기값을 복원했어요.';
      };
      actions.append(reset);
    }
    actions.append(status); section.append(actions);
  }
})();
