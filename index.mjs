import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

const s3Client = new S3Client({ region: "us-east-1" });
const sesClient = new SESClient({ region: "us-east-1" });

const BUCKET_NAME = 'quiz-optidien';
const SENDER_EMAIL = "Tquiz-optidien@yechpa.com"; // <--- DOIT ÊTRE VÉRIFIÉ DANS SES

export const handler = async (event) => {
    try {
        // --- CAS GET : CHARGER LES QUESTIONS ---
        if (event.requestContext.http.method === 'GET') {
            const command = new GetObjectCommand({ Bucket: BUCKET_NAME, Key: 'questions.json' });
            const s3Response = await s3Client.send(command);
            const s3Content = await s3Response.Body.transformToString();
            const allLabs = JSON.parse(s3Content);
            
            const labId = event.queryStringParameters?.labId || 'lab-a';
            return { questions: allLabs[labId] }; // On renvoie l'objet directement
        }

        // --- CAS POST : ENVOYER LE MAIL ---
        if (event.requestContext.http.method === 'POST') {
            const body = JSON.parse(event.body);
            const emailParams = {
                Source: SENDER_EMAIL,
                Destination: { ToAddresses: [body.email] },
                Message: {
                    Subject: { Data: `Score Quiz : ${body.score}/${body.total}` },
                    Body: { Html: { Data: `<h3>Bravo ${body.name}</h3><p>Score: ${body.score}/${body.total}</p>` } }
                }
            };
            await sesClient.send(new SendEmailCommand(emailParams));
            return { message: "Email envoyé" };
        }
    } catch (err) {
        console.error(err);
        return { error: err.message };
    }
};