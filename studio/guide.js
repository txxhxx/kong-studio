// 제작자 안내. 테마 스킬의 틀(theme.template.*)에 id를 넣어 시작 파일로 준다. 여기서 테마 코드를 실행하지 않는다.
{
const { $, say, busy } = window.Collab;
const EMPTY = 'my-theme'; // 틀에 적힌 id
$('start').addEventListener('submit', (e) => { e.preventDefault(); busy(e.submitter, '파일을 만들고 있어요.', async () => {
  const id = $('id').value;
  const files = await Promise.all(['json', 'js'].map(async (ext) => {
    const r = await fetch(`template/theme.template.${ext}`).catch(() => null);
    if (!r?.ok) throw new Error('시작 파일을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    return { name: `${id}/${id}.${ext}`, data: new TextEncoder().encode((await r.text()).replaceAll(EMPTY, id)) };
  }));
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(window.zip(files)), download: `${id}.zip` });
  link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  say(`${id}.zip을 내려받았어요. 압축을 풀고 폴더에 ${id}.png를 넣어 주세요.`);
}); });
}
