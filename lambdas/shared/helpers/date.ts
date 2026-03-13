export const isDayOutOfDate = (date?: string | null) => {
  const TIME_ONE_DAY = 24 * 60 * 60 * 1000;
  if (!date) {
    return false;
  }
  const today = new Date().getTime();
  const expirationDate = new Date(date).getTime() + TIME_ONE_DAY;
  return expirationDate < today;
};
