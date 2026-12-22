import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [eventCreationStatus, setEventCreationStatus] = useState({
    msg: "",
    success: false,
  });
  const [eventInputName, setEventInputName] = useState("");
  const [place, setPlace] = useState("");
  const [orgName, setOrgName] = useState("");
  const [eventName, setEventName] = useState("Evolve Hub");
  const [tasks, setTasks] = useState([]);
  useEffect(() => {
    const ref = async () => {
      const name = await window.evolveAPI.getCurrentDBName();
      const tasks = await window.evolveAPI.getAllTasks();

      setTasks(tasks);
      if (name !== "" && name !== undefined) {
        setEventName(name);
      }
    };
    ref();
  }, []);

  return (
    <div className="w-screen h-screen pt-8 pb-2 flex flex-col gap-10 items-center">
      <p className="text-3xl">{eventName}</p>
      <div className="w-full h-full grid grid-cols-2 px-4">
        <div className="flex flex-col gap-3 col-span-1 border-borderDark border-r-2">
          <form
            action=""
            className="flex flex-col gap-4 items-start"
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="text-2xl ">Start Events</p>
            <input
              type="text"
              value={eventInputName}
              name=""
              id=""
              required
              onChange={(e) => {
                setEventInputName(e.target.value);
              }}
              className="border-2 rounded-xl w-100 h-10 border-borderDark"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="border-2 border-borderDark rounded-lg px-4 py-1 cursor-pointer"
                onClick={async () => {
                  const result =
                    await window.evolveAPI.createNewEvent(eventInputName);
                  setEventCreationStatus(result);
                  if (result.eventName) {
                    setEventName(result.eventName);
                  }
                }}
              >
                Start The event
              </button>

              <p
                className={
                  eventCreationStatus.success ? "text-success" : "text-danger"
                }
              >
                {eventCreationStatus.msg}
              </p>
            </div>
          </form>

          <form
            action=""
            className="flex flex-col gap-4 items-start"
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="text-2xl ">Add Task</p>
            <input
              type="text"
              value={place}
              name=""
              id=""
              required
              placeholder="Type Task Place"
              className="border-2 rounded-xl w-100 h-10 border-borderDark"
              onChange={(e) => setPlace(e.target.value)}
            />
            <input
              type="text"
              value={orgName}
              name=""
              id=""
              required
              placeholder="Type Who sent it"
              className="border-2 rounded-xl w-100 h-10 border-borderDark"
              onChange={(e) => setOrgName(e.target.value)}
            />
            <button
              type="submit"
              className="border-2 border-borderDark rounded-lg px-4 py-1"
              onClick={async () => {
                const result = await window.evolveAPI.addTask(place, orgName);
                setTasks(result);
                setPlace("");
                setOrgName("");
                return;
              }}
            >
              Add Task
            </button>
          </form>
        </div>
        <div className="border-borderDark border-l-2 flex flex-col pl-4">
          <div className="flex flex-col gap-3">
            <p className="text-2xl">Current Running Tasks</p>
            {tasks.map((task) => (
              <div
                key={task.id}
                className="w-70 h-30 bg-bgDark200 flex flex-col justify-between rounded-2xl px-2 py-3"
              >
                <div>
                  <p>{task.placeName}</p>
                  <p className="text-xs text-textMutedDark">
                    Sent By {task.orgName}
                  </p>
                </div>
                <div className="bg-textDark w-20 h-7 rounded-xl flex justify-center items-center cursor-pointer">
                  <p className="text-textLight text-xs select-none">End Task</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
