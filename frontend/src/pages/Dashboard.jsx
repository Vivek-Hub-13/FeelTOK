import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Dashboard() {
    const { user } = useAuth();

    return (
        <div className="bg-white rounded-2xl border border-[#D9DEE8] p-6 sm:p-8 shadow-sm">
            <h1 className="text-2xl font-bold text-[#1F2937]">Welcome, {user?.displayName}!</h1>
            <p className="text-[#5B6472] mt-1">
                Your FeelTok account is active ({user?.email}).
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-5 border border-[#D9DEE8] rounded-xl bg-[#F8F9FC]">
                    <h2 className="font-semibold text-[#1F2937]">Hi Six Emotions</h2>
                    <p className="text-sm text-[#5B6472] mt-1">
                        Record Love, Gratitude, Apology, Appreciation, Mindfulness, or Thank You.
                    </p>
                    <div className="mt-3 text-[#087F8C] font-medium text-sm">Sprint 1 Ready</div>
                </div>

                <div className="p-5 border border-[#D9DEE8] rounded-xl bg-[#F8F9FC]">
                    <h2 className="font-semibold text-[#1F2937]">Profile & Story</h2>
                    <p className="text-sm text-[#5B6472] mt-1">
                        Manage your display name, bio, and personal story.
                    </p>
                    <div className="mt-3 text-[#37478A] font-medium text-sm">Sprint 1 Ready</div>
                </div>

                <div className="p-5 border border-[#D9DEE8] rounded-xl bg-[#F8F9FC]">
                    <h2 className="font-semibold text-[#1F2937]">Group Connections</h2>
                    <p className="text-sm text-[#5B6472] mt-1">
                        Private group spaces with persistent chat history.
                    </p>
                    <div className="mt-3 text-[#5B6472] font-medium text-sm">Sprint 2 Planned</div>
                </div>
            </div>
        </div>
    );
}
