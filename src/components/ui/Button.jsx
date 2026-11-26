export default function Button({
    label = "Button",
    onClick
    }) {
    return (
        <button
        type="button"
        onClick={onClick}
        className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
        {label}
        </button>
    );
}