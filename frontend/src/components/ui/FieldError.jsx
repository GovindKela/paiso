export default function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-2 text-sm font-medium text-danger">
      {message}
    </p>
  )
}
