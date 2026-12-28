import { lazy, Suspense } from 'react';
import {
    Heart, Download, Play, MessageCircle, Shield, Flower,
    Smile, Users, Brain, Mic, GraduationCap, CheckCircle2, Mail, Phone, Globe,
    FingerprintPattern
} from 'lucide-react';
import latter from "../assets/latter.png"
import logo from '../assets/logo2.png'
import { Link } from 'react-router';

const Addy = lazy(() => import('../addy-character/AddyMascot'));

const AddaLoveLandingPage = () => {
    return (
        <div className="min-h-screen bg-[#070514] text-white font-sans selection:bg-pink-500/30">

            {/* Navigation */}
            <nav className="fixed w-full z-50 bg-[#070514]/80 backdrop-blur-md border-b border-white/5 py-4 px-4 sm:px-6 lg:px-12 flex justify-between items-center">
                <div className="flex items-center gap-1">
                    <img src={logo} alt="" className='h-8' />
                    <div className="relative flex items-center">
                        <span className="text-lg font-black italic text-transparent bg-clip-text bg-linear-to-r from-[#FF4D8D] to-[#6C3BFF]">Adda</span>
                        <span className="text-lg font-black italic text-[#FF4D8D] ml-px">Love</span>
                    </div>
                </div>
                <div className="hidden md:flex items-center gap-3 lg:gap-6 text-sm text-gray-300 font-medium">
                    <a href="#" className="hover:text-pink-500 transition-colors border-b-2 border-pink-500 pb-1 text-white">Home</a>
                    <a href="#about" className="hover:text-pink-500 transition-colors">About</a>
                    <a href="#mission" className="hover:text-pink-500 transition-colors">Mission</a>
                    <a href="#vision" className="hover:text-pink-500 transition-colors">Vision</a>
                    <a href="#internship" className="hover:text-pink-500 transition-colors">Internship</a>
                    <a href="#footer" className="hover:text-pink-500 transition-colors">Contact</a>
                </div>
                <a href="/app-release.apk" download="AddaLove.apk" className="bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white px-4 py-2.5 text-sm lg:px-8 lg:py-3.5 lg:text-base rounded-full font-semibold transition-all shadow-[0_0_20px_rgba(236,72,153,0.4)] flex items-center gap-2">
                           Download <Download className="w-4 h-4" />
                        </a>
            </nav>

            {/* Hero Section */}
            <section className="pt-24 pb-10 lg:pt-32 lg:pb-20 px-6 md:px-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-12 items-center justify-items-center lg:justify-items-start text-center lg:text-left">
                <div className="contents lg:block lg:space-y-6">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
                        <Heart className="w-3 h-3 text-pink-500 fill-pink-500" />
                        <span>Connect • Relax • Feel Better</span>
                    </div>
                    <h1 className="text-[clamp(1.875rem,10vw,3.75rem)] lg:text-7xl font-bold leading-tight">
                        Connect. <br className="hidden lg:block" />Relax.<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">
                            Feel Better.
                        </span>
                    </h1>
                    <p className="max-lg:order-2 text-gray-400 text-base sm:text-lg max-w-md leading-relaxed">
                        AddaLove is a social communication platform that helps people connect, have meaningful conversations, and create positive moments together.
                    </p>
                    <div className="max-lg:order-3 flex flex-wrap items-center gap-4 lg:pt-4">
                        <a href="/app-release.apk" download="AddaLove.apk" className="bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white px-8 py-3.5 rounded-full font-semibold transition-all shadow-[0_0_20px_rgba(236,72,153,0.4)] flex items-center gap-2">
                           Download <Download className="w-4 h-4" />
                        </a>
                    </div>
                </div>

                {/* Reserve the stage while the character and artwork load. */}
                <div className="relative isolate mx-auto w-full max-w-xl pointer-events-none select-none">
                    <div className="mx-auto aspect-3/4 w-full max-w-[min(38svh,360px)] lg:max-w-[450px]">
                        <Suspense fallback={null}>
                            <Addy />
                        </Suspense>
                    </div>

                    {/* Floating UI Elements */}
                    <div className="absolute top-[6%] left-0 sm:left-[4%] bg-white/5 backdrop-blur-md border border-white/10 px-3 py-2 rounded-2xl hidden sm:flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-400 to-pink-500 p-[1px]">
                            <div className="w-full h-full rounded-full bg-[#1a1a2e] flex items-center justify-center text-xs">👩🏽</div>
                        </div>
                        <span className="text-xs font-medium text-gray-200">Hello!</span>
                    </div>

                    <div className="absolute top-[12%] right-0 lg:max-xl:top-0 lg:max-xl:-right-3 bg-white/5 backdrop-blur-md border border-white/10 px-3 py-2 rounded-2xl hidden sm:flex items-center gap-3">
                        <span className="text-xs font-medium text-gray-200">Great to<br />meet you 💜</span>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 p-[1px]">
                            <div className="w-full h-full rounded-full bg-[#1a1a2e] flex items-center justify-center text-sm">👨🏻</div>
                        </div>
                    </div>

                    <div className="absolute bottom-[3%] right-0 lg:max-xl:-right-4 bg-white/5 backdrop-blur-md border border-white/10 px-4 py-2 rounded-2xl hidden sm:flex items-center gap-3">
                        <div className="bg-pink-500/20 p-2 rounded-full">
                            <Users className="w-6 h-6 text-pink-500" />
                        </div>
                        <p className="text-[10px] lg:max-xl:max-w-20 text-left text-gray-300 uppercase tracking-wider">Building Connections</p>
                    </div>

                    {/* Background Glow */}
                    <div className="absolute inset-0 -z-10 bg-radial from-pink-600/20 via-purple-600/10 to-transparent to-70%"></div>
                </div>
            </section>

            {/* About Section */}
            <section className="py-20 px-6 md:px-12 max-w-7xl mx-auto" id='about'>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div className="space-y-6">
                        <h2 className="text-3xl md:text-4xl font-bold">
                            What is <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">AddaLove?</span>
                        </h2>
                        <div className="space-y-4 text-gray-400 leading-relaxed">
                            <p>
                                AddaLove is a modern social communication platform designed to help people connect through genuine conversations, friendship, and shared experiences.
                            </p>
                            <p>
                                Whether someone wants to relax after a busy day, meet new people, or simply enjoy a positive conversation, AddaLove provides a welcoming environment where communication comes first.
                            </p>
                            <p>
                                The platform focuses on creating enjoyable and respectful interactions that help people feel connected.
                            </p>
                        </div>

                    </div>

                    {/* Video/Image Card Component */}
                    <div className="bg-[#110D26] rounded-[2rem] p-6 border border-white/5 relative overflow-hidden group">
                        {/* Dark overlay for text readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#110D26] via-transparent to-transparent z-10"></div>

                        <div className="relative z-20 mb-32">
                            <h3 className="text-2xl font-bold mb-2">Adda<span className="text-pink-500">Love</span></h3>
                            <p className="text-gray-300 max-w-[200px] text-sm">A place where conversations create connections.</p>
                            <button className="mt-6 w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-pink-500 transition-colors border border-white/20">
                                <Play className="w-5 h-5 text-white ml-1" fill="currentColor" />
                            </button>
                        </div>

                        {/* Simulated background image (using placeholder since original wasn't provided) */}
                        <div className="absolute top-0 right-0 w-full h-full opacity-60 z-0">
                            <img
                                src="https://images.unsplash.com/photo-1529156069898-49953eb1b5e4?auto=format&fit=crop&q=80"
                                alt="Friends laughing"
                                className="w-full h-full object-cover object-right"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-[#110D26] via-[#110D26]/80 to-transparent"></div>
                        </div>

                        {/* Bottom floating feature badges */}
                        <div className="absolute bottom-6 left-6 right-6 z-20 grid grid-cols-2 lg:grid-cols-4 gap-3">
                            {[
                                { icon: MessageCircle, text: "Meaningful Conversations" },
                                { icon: Shield, text: "Safe & Respectful Community" },
                                { icon: Users, text: "Connect & Make Friends" },
                                { icon: Heart, text: "Relax & Enjoy Every Moment" }
                            ].map((item, idx) => (
                                <div key={idx} className="bg-[#1A1635]/90 backdrop-blur-sm border border-purple-500/20 p-3 rounded-xl flex flex-col items-start gap-2">
                                    <div className="bg-pink-500/20 p-1.5 rounded-lg">
                                        <item.icon className="w-4 h-4 text-pink-500" />
                                    </div>
                                    <span className="text-[10px] font-medium text-gray-200 leading-tight">{item.text}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Mission Section */}
            <section className="py-16 border-y border-white/5 bg-[#0A071A]" id='mission'>
                <div className="max-w-6xl mx-auto px-6 text-center">
                    <h2 className="text-3xl font-bold mb-4">Our <span className="text-pink-500">Mission</span></h2>
                    <p className="text-gray-400 text-sm max-w-xl mx-auto mb-12">
                        We exist to help people overcome loneliness, reduce stress, and bring more joy into everyday life.
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
                        {[
                            { icon: Heart, label: "Reduce Loneliness" },
                            { icon: Flower, label: "Reduce Stress" },
                            { icon: Brain, label: "Free Mind" },
                            { icon: Smile, label: "Have Fun" },
                            { icon: Mic, label: "Enjoy Adda" },
                            { icon: Users, label: "Build Connections" }
                        ].map((item, idx) => (
                            <div key={idx} className="flex flex-col items-center gap-4 group">
                                <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-pink-500/50 group-hover:bg-pink-500/10 transition-all">
                                    <item.icon className="w-7 h-7 text-pink-500" />
                                </div>
                                <span className="text-xs font-medium text-gray-300">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* What Makes AddaLove Different */}
            <section className="py-20 px-6 max-w-7xl mx-auto" id='vision'>
                <h2 className="text-3xl font-bold text-center mb-12">
                    What Makes <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">AddaLove</span> Different
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {[
                        { icon: MessageCircle, title: "Meaningful Conversations", desc: "Connect with people in a friendly and positive environment." },
                        { icon: Shield, title: "Safe Community", desc: "We encourage respectful communication and positive interactions." },
                        { icon: Flower, title: "Stress Relief", desc: "Take a break from your busy routine and enjoy relaxing conversations." },
                        { icon: Smile, title: "Friendly Atmosphere", desc: "A place where people can smile, laugh, and make new friends." },
                        { icon: Users, title: "Community First", desc: "We believe every interaction should promote kindness and respect." }
                    ].map((feature, idx) => (
                        <div key={idx} className="bg-[#110D26] border border-purple-500/20 rounded-2xl p-6 text-center hover:-translate-y-2 transition-transform duration-300 group">
                            <div className="w-14 h-14 mx-auto bg-pink-500/10 rounded-2xl flex items-center justify-center mb-6 border border-pink-500/20 group-hover:bg-pink-500/20 transition-colors">
                                <feature.icon className="w-7 h-7 text-pink-500" />
                            </div>
                            <h3 className="font-semibold mb-3 text-sm">{feature.title}</h3>
                            <p className="text-xs text-gray-400 leading-relaxed">{feature.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Internship Program Section (Centered & Expanded since Verify is removed) */}
            <section className="py-10 px-6 max-w-4xl mx-auto mb-20" id='internship'>
                <div className="bg-gradient-to-br from-[#1A1635] to-[#0D0A1F] border border-purple-500/30 rounded-3xl p-8 md:p-10 relative overflow-hidden shadow-[0_0_30px_rgba(168,85,247,0.1)]">
                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
                        <div className="flex-1 space-y-6">
                            <div className="flex items-center gap-3">
                                <div className="bg-white/10 p-2 rounded-lg">
                                    <GraduationCap className="w-6 h-6 text-purple-400" />
                                </div>
                                <h2 className="text-2xl font-bold">Internship Program</h2>
                            </div>
                            <p className="text-sm text-gray-300 leading-relaxed max-w-md">
                                At AddaLove, interns gain practical experience while working on real-world projects.
                            </p>

                            <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-2">
                                {[
                                    "Product Development", "Graphic Design",
                                    "UI/UX Design", "Video Editing",
                                    "Content Creation", "Web Development",
                                    "Marketing", "Artificial Intelligence",
                                    "Social Media", "Customer Experience"
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-pink-500 flex-shrink-0" />
                                        <span className="text-xs text-gray-300">{item}</span>
                                    </div>
                                ))}
                            </div>

                            <button className="mt-4 bg-purple-600/20 hover:bg-purple-600/40 border border-purple-500/50 text-white px-8 py-2.5 rounded-full text-sm font-medium transition-colors">
                                Learn More
                            </button>
                        </div>

                        {/* 3D Scroll graphic simulation */}
                        <div className="w-48 h-48  rounded-2xl border border-white/10 flex items-center justify-center relative shadow-inner">
                            <img src={latter} alt="" />
                        </div>
                    </div>

                    {/* Decorative Glow */}
                    <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-purple-600/20 blur-[80px] rounded-full z-0"></div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-white/5 bg-[#05030E] pt-16 pb-8" id='footer'>
                <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
                    {/* Brand Info */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-6">
                            <img src={logo} alt="" className='h-8' />
                            <div className="relative flex items-center">
                                <span className="text-lg font-black italic text-transparent bg-clip-text bg-linear-to-r from-[#FF4D8D] to-[#6C3BFF]">Adda</span>
                                <span className="text-lg font-black italic text-[#FF4D8D] ml-px">Love</span>
                            </div>
                        </div>
                        <p className="text-sm text-gray-400">Connecting People.</p>
                        <p className="text-sm text-gray-400">Creating Smiles.</p>
                        <p className="text-sm text-gray-400 mb-6">Building Positive Conversations.</p>
                        <div className="flex gap-4">
                            <a href="#" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-500 transition-colors">
                                <FingerprintPattern className="w-4 h-4" />
                            </a>
                            <a href="#" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-500 transition-colors">
                                <FingerprintPattern className="w-4 h-4" />
                            </a>
                            <a href="#" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-500 transition-colors">
                                <FingerprintPattern className="w-4 h-4" />
                            </a>
                            <a href="#" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-pink-500/20 hover:text-pink-500 transition-colors">
                                <FingerprintPattern className="w-4 h-4" />
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h4 className="font-semibold mb-6">Quick Links</h4>
                        <div className="grid gap-x-4 gap-y-3">

                            <Link onClick={() => {
                                window.scrollTo({
                                    top: 0,
                                    left: 0,
                                    behavior: 'smooth',
                                });
                            }} to="/PrivacyPolicy" className="text-sm text-gray-400 hover:text-pink-500 transition-colors">Privacy Polic</Link>
                            <Link  onClick={() => {
                                window.scrollTo({
                                    top: 0,
                                    left: 0,
                                    behavior: 'smooth',
                                });
                            }} to="/termsAndconditions" className="text-sm text-gray-400 hover:text-pink-500 transition-colors">Terms & Conditionsy</Link>


                            <Link onClick={() => {
                                window.scrollTo({
                                    top: 0,
                                    left: 0,
                                    behavior: 'smooth',
                                });
                            }} to="/communityguidelines" className="text-sm text-gray-400 hover:text-pink-500 transition-colors">Community Guidelines</Link>

                        </div>
                    </div>

                    {/* Contact Us */}
                    <div>
                        <h4 className="font-semibold mb-6">Contact Us</h4>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Mail className="w-4 h-4 text-purple-500" />
                                <a href="mailto:hello@addalove.com"><span className="text-sm text-gray-400">hello@addalove.com</span></a>
                            </div>
                            <div className="flex items-center gap-3">
                                <Phone className="w-4 h-4 text-purple-500" />
                               <a href="tel:9477723538"><span className="text-sm text-gray-400">+91 9477723538</span></a> 
                            </div>
                            <div className="flex items-center gap-3">
                                <Globe className="w-4 h-4 text-purple-500" />
                                <span className="text-sm text-gray-400">www.addalove.com</span>
                            </div>

                        </div>
                    </div>
                </div>

                <div className="text-center text-[15px] text-gray-500 pt-8 border-t border-white/5">
                    © 2026 AddaLove. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default AddaLoveLandingPage;
