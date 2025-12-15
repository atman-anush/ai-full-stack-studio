import { motion } from 'framer-motion';

const steps = [
  {
    number: '01',
    title: 'Create a Project',
    description: 'Start fresh or use a template. Your project is saved automatically in the cloud.',
  },
  {
    number: '02',
    title: 'Build with AI',
    description: 'Write code in the editor or chat with AI to generate components and fix bugs.',
  },
  {
    number: '03',
    title: 'Preview Live',
    description: 'See your changes instantly in the live preview. Test interactions in real-time.',
  },
  {
    number: '04',
    title: 'Export & Deploy',
    description: 'Download your project as a ZIP file, ready to deploy anywhere you want.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 px-4 relative bg-muted/30">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            From idea to deployment in minutes, not days.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative"
            >
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-primary/50 to-transparent" />
              )}
              
              <div className="text-5xl font-bold gradient-text mb-4">{step.number}</div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
