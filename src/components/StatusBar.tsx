export function StatusBar({ text }: { text: string }) {
  return (
    <p className="status" role="status">
      {text}
    </p>
  );
}
