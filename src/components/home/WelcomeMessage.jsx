export default function WelcomeMessage() {
    const projectName = "Sthapna";
    const slogan = "Build Ideas Into Reality.";

    return (
        <div className="flex flex-col items-center">
        <h1 className="text-5xl font-bold text-blue-600">
            {projectName}
        </h1>

        <p className="mt-4 text-lg text-slate-600">
            {slogan}
        </p>
        </div>
    );
}