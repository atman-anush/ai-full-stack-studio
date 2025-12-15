import { motion } from 'framer-motion';
import { Code2, MessageSquare, Eye, Download, Palette, Shield } from 'lucide-react';

const features = [
  {
    icon: Code2,
    title: 'Professional Code Editor',
    description: 'Monaco Editor with syntax highlighting, IntelliSense, and multi-file support. The same editor that powers VS Code.',
  },
  {
    icon: MessageSquare,
    title: 'AI Chat Assistant',
    description: 'Get instant help with your code. Ask questions, generate components, debug issues, and get explanations.',
  },
  {
    icon: Palette,
    title: 'Visual Builder',
    description: 'Drag and drop UI components to build interfaces visually. Perfect for rapid prototyping.',
  },
  {
    icon: Eye,
    title: 'Live Preview',
    description: 'See your changes in real-time with hot reload. No more constant refreshing.',
  },
  {
    icon: Download,
    title: 'Export as ZIP',
    description: 'Download your complete project as a ZIP file. Ready for deployment anywhere.',
  },
  {
    icon: Shield,
    title: 'Cloud Saved',
    description: 'Your projects are securely saved in the cloud. Access them from anywhere.',
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Everything You Need to
            <span className="gradient-text"> Build</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A complete development environment with AI superpowers, right in your browser.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group p-6 rounded-xl bg-card border hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center mb-4 group-hover:glow-primary transition-all">
                <feature.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
