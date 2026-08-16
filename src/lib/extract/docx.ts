export const extractDocxText = async (file: File): Promise<string> => {
  const { default: mammoth } = await import('mammoth');
  const { value } = await mammoth.extractRawText({
    arrayBuffer: await file.arrayBuffer(),
  });

  return value;
};
