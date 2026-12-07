// 기준 시각: 2026년 7월 15일 오후 3시
it('만료일 당일은 시각이 지났어도 유효', () => {
  // 만료 시각이 오늘 오전 9시인 수강권
  const info = getMembershipDisplayInfo(
    membership({ endDateEpochMillis: at('2026-07-15T09:00:00') })
  );
  expect(info.text).toBe('오늘 만료 예정 (잔여 10회)');
});
