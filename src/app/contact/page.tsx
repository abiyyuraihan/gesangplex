import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black font-sans pt-24 pb-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold font-heading mb-4">Get in Touch</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Have a custom detailed project or need expert advice? Our team is ready to assist you.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 max-w-6xl mx-auto">
          {/* Contact Info */}
          <div className="lg:col-span-1 space-y-8">
            <Card className="border-border/50 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
                <CardDescription>Reach out to us directly.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                 <div className="flex items-start gap-4">
                   <MapPin className="w-5 h-5 text-gold shrink-0 mt-1" />
                   <div>
                     <p className="font-bold">Headquarters</p>
                     <p className="text-sm text-muted-foreground">
                       Jl. Industri Raya No. 88<br/>
                       Jakarta Utara, 14350<br/>
                       Indonesia
                     </p>
                   </div>
                 </div>
                 
                 <div className="flex items-start gap-4">
                   <Phone className="w-5 h-5 text-gold shrink-0 mt-1" />
                   <div>
                     <p className="font-bold">Phone</p>
                     <p className="text-sm text-muted-foreground">+62 21 5555 8888</p>
                     <p className="text-sm text-muted-foreground">+62 812 3456 7890 (WhatsApp)</p>
                   </div>
                 </div>

                 <div className="flex items-start gap-4">
                   <Mail className="w-5 h-5 text-gold shrink-0 mt-1" />
                   <div>
                     <p className="font-bold">Email</p>
                     <p className="text-sm text-muted-foreground">sales@gesangplex.co.id</p>
                     <p className="text-sm text-muted-foreground">support@gesangplex.co.id</p>
                   </div>
                 </div>

                 <div className="flex items-start gap-4">
                   <Clock className="w-5 h-5 text-gold shrink-0 mt-1" />
                   <div>
                     <p className="font-bold">Opening Hours</p>
                     <p className="text-sm text-muted-foreground">Mon - Fri: 08:00 - 17:00</p>
                     <p className="text-sm text-muted-foreground">Sat: 08:00 - 14:00</p>
                   </div>
                 </div>
              </CardContent>
            </Card>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-2">
            <Card className="h-full border-border/50 bg-white dark:bg-zinc-900">
               <CardHeader>
                 <CardTitle>Send us a Message</CardTitle>
                 <CardDescription>We usually respond within 24 hours.</CardDescription>
               </CardHeader>
               <CardContent>
                 <form className="space-y-6">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                       <label className="text-sm font-medium">Name</label>
                       <Input placeholder="Your Name" />
                     </div>
                     <div className="space-y-2">
                       <label className="text-sm font-medium">Email</label>
                       <Input type="email" placeholder="your@email.com" />
                     </div>
                   </div>
                   
                   <div className="space-y-2">
                     <label className="text-sm font-medium">Subject</label>
                     <Input placeholder="Project Inquiry / Support" />
                   </div>

                   <div className="space-y-2">
                     <label className="text-sm font-medium">Message</label>
                     <Textarea placeholder="Tell us about your project needs..." className="min-h-[150px]" />
                   </div>

                   <Button className="w-full bg-gold hover:bg-gold/90 text-white font-bold h-12">
                     Send Message
                   </Button>
                 </form>
               </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
