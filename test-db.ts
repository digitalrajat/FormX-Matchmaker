import fs from "fs";
import path from "path";
import { initializeApp } from "firebase/app";
import { initializeFirestore, collection, getDocs, doc, setDoc } from "firebase/firestore";
import { getStorage, ref, uploadString } from "firebase/storage";

async function runDiagnostics() {
  console.log("Starting Firebase diagnostics with Long Polling enabled...");
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (!fs.existsSync(configPath)) {
    console.error("Config file not found!");
    return;
  }
  
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  console.log("Using config project ID:", config.projectId);
  console.log("Using databaseId:", config.firestoreDatabaseId);
  
  try {
    const app = initializeApp(config);
    const db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    }, config.firestoreDatabaseId);
    
    console.log("Testing Firestore Read on 'forms' collection...");
    const formsCol = collection(db, "forms");
    const snapshot = await getDocs(formsCol);
    console.log("Firestore Read Success! Found forms count:", snapshot.size);
    snapshot.docs.forEach(doc => {
      console.log(` - ID: ${doc.id}, Title: ${doc.data().title}`);
    });
    
    console.log("Testing Firestore Write to 'forms/diagnostics-test'...");
    const testDocRef = doc(db, "forms", "diagnostics-test");
    await setDoc(testDocRef, {
      id: "diagnostics-test",
      title: "Diagnostics Test Form",
      createdAt: new Date().toISOString(),
      categories: []
    });
    console.log("Firestore Write Success!");
    
    console.log("Testing Firebase Storage...");
    const storage = getStorage(app);
    const testFileRef = ref(storage, "uploads/diagnostics-test.txt");
    await uploadString(testFileRef, "diagnostics content", "raw");
    console.log("Firebase Storage Write Success!");
    
  } catch (error: any) {
    console.error("DIAGNOSTICS EXCEPTION CAUGHT:");
    console.error("Message:", error.message);
    console.error("Stack trace:", error.stack);
  }
}

runDiagnostics();
